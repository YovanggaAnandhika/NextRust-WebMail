use crate::config::AppConfig;
use crate::mail::crypto::encrypt_at_rest;
use crate::mail::mime::{extract_snippet, normalize_subject};
use crate::storage::LocalStorage;
use serde::Serialize;
use sqlx::PgPool;
use std::sync::Arc;
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::{TcpListener, TcpStream};
use uuid::Uuid;

#[derive(Serialize)]
struct InboundStoredBody {
    text: String,
    html: String,
}

pub async fn start_listener(addr: String, config: Arc<AppConfig>, pool: PgPool) {
    match TcpListener::bind(&addr).await {
        Ok(listener) => {
            tracing::info!("SMTP Inbound MTA berjalan di {addr}");
            loop {
                if let Ok((stream, peer)) = listener.accept().await {
                    let cfg = Arc::clone(&config);
                    let db = pool.clone();
                    tokio::spawn(async move {
                        if let Err(e) = handle_smtp_session(stream, &cfg, &db).await {
                            tracing::debug!("SMTP inbound session {peer} berakhir: {e}");
                        }
                    });
                }
            }
        }
        Err(e) => tracing::warn!("Gagal bind SMTP Inbound {addr}: {e}"),
    }
}

async fn handle_smtp_session(
    stream: TcpStream,
    config: &AppConfig,
    pool: &PgPool,
) -> std::io::Result<()> {
    let (reader, mut writer) = stream.into_split();
    let mut lines = BufReader::new(reader).lines();
    let hostname = &config.mail_hostname;

    writer
        .write_all(format!("220 {hostname} ESMTP DKAMAIL\r\n").as_bytes())
        .await?;

    let mut mail_from = String::new();
    let mut rcpt_to: Vec<String> = Vec::new();
    let mut raw_data = Vec::<String>::new();
    let mut in_data = false;

    while let Some(line) = lines.next_line().await? {
        if in_data {
            if line == "." {
                in_data = false;
                let delivered =
                    deliver_inbound_mail(pool, config, &mail_from, &rcpt_to, &raw_data.join("\n"))
                        .await;
                raw_data.clear();
                if delivered {
                    writer.write_all(b"250 2.0.0 Ok: delivered to mailbox\r\n").await?;
                } else {
                    writer.write_all(b"550 5.1.1 Recipient mailbox not found\r\n").await?;
                }
            } else {
                raw_data.push(line.strip_prefix("..").unwrap_or(&line).to_string());
            }
            continue;
        }

        let upper = line.to_uppercase();
        if upper.starts_with("EHLO") || upper.starts_with("HELO") {
            writer
                .write_all(format!("250-{hostname}\r\n250-SIZE 26214400\r\n250 8BITMIME\r\n").as_bytes())
                .await?;
        } else if upper.starts_with("MAIL FROM:") {
            mail_from = extract_angle_addr(&line[10..]);
            rcpt_to.clear();
            writer.write_all(b"250 2.1.0 Ok\r\n").await?;
        } else if upper.starts_with("RCPT TO:") {
            let addr = extract_angle_addr(&line[8..]);
            if !addr.is_empty() {
                rcpt_to.push(addr);
            }
            writer.write_all(b"250 2.1.5 Ok\r\n").await?;
        } else if upper == "DATA" {
            in_data = true;
            writer.write_all(b"354 End data with <CR><LF>.<CR><LF>\r\n").await?;
        } else if upper == "QUIT" {
            writer.write_all(b"221 2.0.0 Bye\r\n").await?;
            break;
        } else {
            writer.write_all(b"250 Ok\r\n").await?;
        }
    }
    Ok(())
}

fn extract_angle_addr(raw: &str) -> String {
    let trimmed = raw.trim();
    if let (Some(s), Some(e)) = (trimmed.find('<'), trimmed.rfind('>')) {
        return trimmed[s + 1..e].trim().to_lowercase();
    }
    trimmed.to_lowercase()
}

async fn deliver_inbound_mail(
    pool: &PgPool,
    config: &AppConfig,
    sender: &str,
    recipients: &[String],
    raw_mime: &str,
) -> bool {
    let (headers_part, body_part) = raw_mime.split_once("\n\n").unwrap_or(("", raw_mime));
    let mut subject = "(Tanpa Subjek)".to_string();
    let mut rfc_msg_id = format!("<{}@{}>", Uuid::new_v4(), config.mail_hostname);

    for line in headers_part.lines() {
        let lower = line.to_lowercase();
        if lower.starts_with("subject:") {
            subject = line[8..].trim().to_string();
        } else if lower.starts_with("message-id:") {
            rfc_msg_id = line[11..].trim().to_string();
        }
    }

    let snippet = extract_snippet(body_part, 140);
    let norm_subj = normalize_subject(&subject);
    let storage = LocalStorage::new(&config.storage_root);
    let mut any_delivered = false;

    for rcpt in recipients {
        let Ok(Some(mailbox_id)) = sqlx::query_scalar::<_, Uuid>(
            "SELECT id FROM mailboxes WHERE LOWER(email_address) = LOWER($1) AND is_active = TRUE LIMIT 1",
        )
        .bind(rcpt)
        .fetch_optional(pool)
        .await
        else {
            continue;
        };

        let Ok(Some(inbox_id)) = sqlx::query_scalar::<_, Uuid>(
            "SELECT id FROM folders WHERE mailbox_id = $1 AND slug = 'inbox' LIMIT 1",
        )
        .bind(mailbox_id)
        .fetch_optional(pool)
        .await
        else {
            continue;
        };

        let Ok(thread_id) = sqlx::query_scalar::<_, Uuid>(
            "INSERT INTO threads (mailbox_id, subject_normalized, snippet, unread_count) VALUES ($1, $2, $3, 1) RETURNING id",
        )
        .bind(mailbox_id)
        .bind(&norm_subj)
        .bind(&snippet)
        .fetch_one(pool)
        .await
        else {
            continue;
        };

        let object_uuid = Uuid::new_v4();
        let Ok(payload) = serde_json::to_vec(&InboundStoredBody {
            text: body_part.to_string(),
            html: String::new(),
        }) else {
            continue;
        };
        let Ok(enc) = encrypt_at_rest(&config.master_encryption_key, object_uuid, &payload) else {
            continue;
        };
        if storage
            .write_encrypted_object("messages", object_uuid, &enc.ciphertext)
            .await
            .is_err()
        {
            continue;
        }

        let uid: i64 = sqlx::query_scalar(
            "UPDATE folders SET uid_next = uid_next + 1 WHERE id = $1 RETURNING uid_next - 1",
        )
        .bind(inbox_id)
        .fetch_one(pool)
        .await
        .unwrap_or(1);

        if let Ok(msg_id) = sqlx::query_scalar::<_, Uuid>(
            "INSERT INTO messages (mailbox_id, thread_id, folder_id, imap_uid, rfc_message_id, subject, snippet, size_bytes, storage_object_uuid, encryption_salt, encryption_nonce) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id",
        )
        .bind(mailbox_id)
        .bind(thread_id)
        .bind(inbox_id)
        .bind(uid)
        .bind(&rfc_msg_id)
        .bind(&subject)
        .bind(&snippet)
        .bind(payload.len() as i64)
        .bind(object_uuid)
        .bind(&enc.salt)
        .bind(&enc.nonce)
        .fetch_one(pool)
        .await
        {
            let _ = sqlx::query(
                "INSERT INTO message_recipients (message_id, recipient_type, email_address) VALUES ($1, 'from', $2), ($1, 'to', $3)",
            )
            .bind(msg_id)
            .bind(sender)
            .bind(rcpt)
            .execute(pool)
            .await;
            any_delivered = true;
        }
    }
    any_delivered
}
