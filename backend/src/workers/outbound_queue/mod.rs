mod mime_builder;
mod smtp_client;

use crate::config::AppConfig;
use crate::mail::crypto::encrypt_at_rest;
use crate::storage::LocalStorage;
use hickory_resolver::config::{ResolverConfig, ResolverOpts};
use hickory_resolver::TokioAsyncResolver;
use mime_builder::build_signed_mime;
use serde::Serialize;
use smtp_client::send_via_mx_smtp;
use sqlx::PgPool;
use std::sync::Arc;
use std::time::Duration;
use uuid::Uuid;

#[derive(Serialize)]
struct BounceBody {
    text: String,
    html: String,
}

pub async fn run_loop(pool: PgPool, config: Arc<AppConfig>) {
    let resolver = TokioAsyncResolver::tokio(ResolverConfig::cloudflare(), ResolverOpts::default());
    loop {
        if let Err(e) = process_pending_batch(&pool, &config, &resolver).await {
            tracing::warn!("Outbound queue batch error: {e}");
        }
        tokio::time::sleep(Duration::from_secs(10)).await;
    }
}

async fn process_pending_batch(
    pool: &PgPool,
    config: &AppConfig,
    resolver: &TokioAsyncResolver,
) -> Result<(), sqlx::Error> {
    let jobs: Vec<(Uuid, Uuid, String, String, i32, i32)> = sqlx::query_as(
        "SELECT id, message_id, sender_address, recipient_address, retry_count, max_retries FROM outbound_queue WHERE status = 'pending' AND next_attempt_at <= NOW() ORDER BY next_attempt_at ASC LIMIT 20",
    )
    .fetch_all(pool)
    .await?;

    for (job_id, message_id, sender, recipient, retry_count, max_retries) in jobs {
        let domain = recipient.split('@').nth(1).unwrap_or("");
        let mx_hosts = lookup_mx_hosts(resolver, domain).await;
        if mx_hosts.is_empty() {
            handle_failure(pool, config, FailureInfo { job_id, sender: &sender, recipient: &recipient, retry_count, max_retries, mx_host: "", code: 451, reason: "MX lookup gagal" }).await?;
            continue;
        }

        let raw_mime = match build_signed_mime(pool, config, message_id, &sender, &recipient).await {
            Ok(m) => m,
            Err(e) => {
                let err = format!("Build MIME gagal: {e}");
                handle_failure(pool, config, FailureInfo { job_id, sender: &sender, recipient: &recipient, retry_count, max_retries, mx_host: &mx_hosts[0], code: 550, reason: &err }).await?;
                continue;
            }
        };

        let mut last_err = (421u16, String::from("Tidak ada MX yang merespons"));
        let mut delivered: Option<(String, u16, String)> = None;
        for mx in &mx_hosts {
            match send_via_mx_smtp(mx, &config.mail_hostname, &sender, &recipient, &raw_mime).await {
                Ok((code, msg)) => {
                    delivered = Some((mx.clone(), code, msg));
                    break;
                }
                Err((code, msg)) => {
                    last_err = (code, msg);
                    if code >= 500 {
                        break;
                    }
                }
            }
        }

        if let Some((mx, code, msg)) = delivered {
            record_attempt(pool, job_id, &mx, code as i32, &msg).await?;
            sqlx::query("UPDATE outbound_queue SET status = 'sent', updated_at = NOW() WHERE id = $1")
                .bind(job_id)
                .execute(pool)
                .await?;
        } else {
            let mx = mx_hosts.first().map(String::as_str).unwrap_or("");
            handle_failure(pool, config, FailureInfo { job_id, sender: &sender, recipient: &recipient, retry_count, max_retries, mx_host: mx, code: last_err.0, reason: &last_err.1 }).await?;
        }
    }
    Ok(())
}

async fn lookup_mx_hosts(resolver: &TokioAsyncResolver, domain: &str) -> Vec<String> {
    let Ok(res) = resolver.mx_lookup(domain).await else {
        return Vec::new();
    };
    let mut records: Vec<_> = res.iter().collect();
    records.sort_by_key(|m| m.preference());
    records.into_iter().map(|m| m.exchange().to_utf8()).collect()
}

async fn record_attempt(
    pool: &PgPool,
    job_id: Uuid,
    mx_host: &str,
    code: i32,
    msg: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query("INSERT INTO outbound_queue_attempts (queue_id, mx_host, smtp_code, response_message) VALUES ($1, $2, $3, $4)")
        .bind(job_id)
        .bind(mx_host)
        .bind(code)
        .bind(msg)
        .execute(pool)
        .await?;
    Ok(())
}

struct FailureInfo<'a> {
    job_id: Uuid,
    sender: &'a str,
    recipient: &'a str,
    retry_count: i32,
    max_retries: i32,
    mx_host: &'a str,
    code: u16,
    reason: &'a str,
}

async fn handle_failure(
    pool: &PgPool,
    config: &AppConfig,
    info: FailureInfo<'_>,
) -> Result<(), sqlx::Error> {
    record_attempt(pool, info.job_id, info.mx_host, info.code as i32, info.reason).await?;
    let permanent = info.code >= 500 || info.retry_count + 1 >= info.max_retries;
    if permanent {
        sqlx::query("UPDATE outbound_queue SET status = 'failed', retry_count = retry_count + 1, last_error = $1, updated_at = NOW() WHERE id = $2")
            .bind(info.reason)
            .bind(info.job_id)
            .execute(pool)
            .await?;
        let _ = create_dsn_bounce(pool, config, info.sender, info.recipient, info.code, info.reason).await;
    } else {
        let backoff_mins = 5 * (1i32 << info.retry_count.min(5));
        sqlx::query("UPDATE outbound_queue SET status = 'pending', retry_count = retry_count + 1, last_error = $1, next_attempt_at = NOW() + make_interval(mins => $2), updated_at = NOW() WHERE id = $3")
            .bind(info.reason)
            .bind(backoff_mins)
            .bind(info.job_id)
            .execute(pool)
            .await?;
    }
    Ok(())
}

async fn create_dsn_bounce(
    pool: &PgPool,
    config: &AppConfig,
    sender: &str,
    recipient: &str,
    code: u16,
    reason: &str,
) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let mb: Option<(Uuid, Uuid)> = sqlx::query_as(
        "SELECT m.id, f.id FROM mailboxes m INNER JOIN folders f ON f.mailbox_id = m.id AND f.slug = 'inbox' WHERE LOWER(m.email_address) = LOWER($1) LIMIT 1",
    )
    .bind(sender)
    .fetch_optional(pool)
    .await?;
    let Some((mailbox_id, inbox_id)) = mb else { return Ok(()); };

    let subj = format!("Undelivered Mail Returned to Sender ({recipient})");
    let text = format!("Pengiriman ke {recipient} gagal permanen (SMTP {code}):\n{reason}");
    let payload = serde_json::to_vec(&BounceBody {
        text: text.clone(),
        html: format!("<p>{text}</p>"),
    })?;
    let obj_id = Uuid::new_v4();
    let enc = encrypt_at_rest(&config.master_encryption_key, obj_id, &payload)?;
    LocalStorage::new(&config.storage_root).write_encrypted_object("messages", obj_id, &enc.ciphertext).await?;

    let thread_id: Uuid = sqlx::query_scalar("INSERT INTO threads (mailbox_id, subject_normalized, snippet, unread_count) VALUES ($1, $2, $3, 1) RETURNING id")
        .bind(mailbox_id).bind(&subj).bind(&text[..text.len().min(120)]).fetch_one(pool).await?;
    let uid: i64 = sqlx::query_scalar("UPDATE folders SET uid_next = uid_next + 1 WHERE id = $1 RETURNING uid_next - 1").bind(inbox_id).fetch_one(pool).await?;
    let msg_id: Uuid = sqlx::query_scalar(
        "INSERT INTO messages (mailbox_id, thread_id, folder_id, imap_uid, rfc_message_id, subject, snippet, size_bytes, storage_object_uuid, encryption_salt, encryption_nonce) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id",
    )
    .bind(mailbox_id).bind(thread_id).bind(inbox_id).bind(uid)
    .bind(format!("<dsn-{}@{}>", Uuid::new_v4(), config.mail_hostname))
    .bind(&subj).bind(&text[..text.len().min(120)]).bind(payload.len() as i64)
    .bind(obj_id).bind(&enc.salt).bind(&enc.nonce).fetch_one(pool).await?;
    sqlx::query("INSERT INTO message_recipients (message_id, recipient_type, display_name, email_address) VALUES ($1, 'from', 'Mail Delivery System', $2)")
        .bind(msg_id).bind(format!("mailer-daemon@{}", config.mail_hostname)).execute(pool).await?;
    Ok(())
}
