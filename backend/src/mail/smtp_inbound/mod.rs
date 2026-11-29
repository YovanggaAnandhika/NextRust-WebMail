mod auth_verify;

use crate::config::AppConfig;
use crate::mail::crypto::encrypt_at_rest;
use crate::mail::mime::{extract_snippet, normalize_subject};
use crate::mail::tls::load_or_generate_tls_acceptor;
use crate::storage::LocalStorage;
use auth_verify::{check_spf_record, resolve_folder_by_filters};
use serde::Serialize;
use sqlx::PgPool;
use std::sync::Arc;
use tokio::io::{AsyncBufReadExt, AsyncRead, AsyncWrite, AsyncWriteExt, BufReader};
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
                        if let Err(e) = handle_tcp_session(stream, &cfg, &db).await {
                            tracing::debug!("SMTP inbound session {peer} berakhir: {e}");
                        }
                    });
                }
            }
        }
        Err(e) => tracing::warn!("Gagal bind SMTP Inbound {addr}: {e}"),
    }
}

async fn handle_tcp_session(
    stream: TcpStream,
    config: &AppConfig,
    pool: &PgPool,
) -> std::io::Result<()> {
    let mut reader = BufReader::new(stream);
    let hostname = &config.mail_hostname;
    reader
        .get_mut()
        .write_all(format!("220 {hostname} ESMTP DKAMAIL\r\n").as_bytes())
        .await?;

    let mut line = String::new();
    loop {
        line.clear();
        if reader.read_line(&mut line).await? == 0 {
            return Ok(());
        }
        let upper = line.trim().to_uppercase();
        if upper.starts_with("EHLO") || upper.starts_with("HELO") {
            reader
                .get_mut()
                .write_all(format!("250-{hostname}\r\n250-STARTTLS\r\n250-SIZE 26214400\r\n250 8BITMIME\r\n").as_bytes())
                .await?;
        } else if upper == "STARTTLS" {
            if let Ok(acceptor) = load_or_generate_tls_acceptor(pool, hostname).await {
                reader.get_mut().write_all(b"220 2.0.0 Ready to start TLS\r\n").await?;
                let tcp = reader.into_inner();
                let tls = acceptor.accept(tcp).await?;
                return run_smtp_commands(BufReader::new(tls), config, pool).await;
            }
            reader.get_mut().write_all(b"454 TLS unavailable\r\n").await?;
        } else {
            return process_command_line(&mut reader, &line, config, pool).await;
        }
    }
}

async fn run_smtp_commands<S: AsyncRead + AsyncWrite + Unpin>(
    mut reader: BufReader<S>,
    config: &AppConfig,
    pool: &PgPool,
) -> std::io::Result<()> {
    let mut line = String::new();
    while reader.read_line(&mut line).await? > 0 {
        process_command_line(&mut reader, &line, config, pool).await?;
        line.clear();
    }
    Ok(())
}

async fn process_command_line<S: AsyncRead + AsyncWrite + Unpin>(
    reader: &mut BufReader<S>,
    first_line: &str,
    config: &AppConfig,
    pool: &PgPool,
) -> std::io::Result<()> {
    let mut mail_from = String::new();
    let mut rcpt_to: Vec<String> = Vec::new();
    let mut raw_data = Vec::<String>::new();
    let mut in_data = false;
    let mut current = first_line.to_string();

    loop {
        let trimmed = current.trim_end_matches(['\r', '\n']);
        if in_data {
            if trimmed == "." {
                in_data = false;
                let ok = deliver_inbound_mail(pool, config, &mail_from, &rcpt_to, &raw_data.join("\n")).await;
                raw_data.clear();
                let reply = if ok { b"250 2.0.0 Ok: delivered to mailbox\r\n".as_slice() } else { b"550 5.1.1 Recipient mailbox not found\r\n".as_slice() };
                reader.get_mut().write_all(reply).await?;
            } else {
                raw_data.push(trimmed.strip_prefix("..").unwrap_or(trimmed).to_string());
            }
        } else {
            let upper = trimmed.to_uppercase();
            if upper.starts_with("EHLO") || upper.starts_with("HELO") {
                reader.get_mut().write_all(format!("250-{}\r\n250-SIZE 26214400\r\n250 8BITMIME\r\n", config.mail_hostname).as_bytes()).await?;
            } else if upper.starts_with("MAIL FROM:") {
                mail_from = extract_angle_addr(&trimmed[10..]);
                rcpt_to.clear();
                reader.get_mut().write_all(b"250 2.1.0 Ok\r\n").await?;
            } else if upper.starts_with("RCPT TO:") {
                let addr = extract_angle_addr(&trimmed[8..]);
                if !addr.is_empty() { rcpt_to.push(addr); }
                reader.get_mut().write_all(b"250 2.1.5 Ok\r\n").await?;
            } else if upper == "DATA" {
                in_data = true;
                reader.get_mut().write_all(b"354 End data with <CR><LF>.<CR><LF>\r\n").await?;
            } else if upper == "QUIT" {
                reader.get_mut().write_all(b"221 2.0.0 Bye\r\n").await?;
                break;
            } else {
                reader.get_mut().write_all(b"250 Ok\r\n").await?;
            }
        }
        current.clear();
        if reader.read_line(&mut current).await? == 0 { break; }
    }
    Ok(())
}

fn extract_angle_addr(raw: &str) -> String {
    let t = raw.trim();
    if let (Some(s), Some(e)) = (t.find('<'), t.rfind('>')) {
        return t[s + 1..e].trim().to_lowercase();
    }
    t.to_lowercase()
}

async fn deliver_inbound_mail(pool: &PgPool, config: &AppConfig, sender: &str, recipients: &[String], raw_mime: &str) -> bool {
    let (headers_part, body_part) = raw_mime.split_once("\n\n").unwrap_or(("", raw_mime));
    let mut subject = "(Tanpa Subjek)".to_string();
    let mut rfc_msg_id = format!("<{}@{}>", Uuid::new_v4(), config.mail_hostname);
    for line in headers_part.lines() {
        let lower = line.to_lowercase();
        if lower.starts_with("subject:") { subject = line[8..].trim().to_string(); }
        else if lower.starts_with("message-id:") { rfc_msg_id = line[11..].trim().to_string(); }
    }

    let spf_status = check_spf_record(sender).await;
    let snippet = extract_snippet(body_part, 140);
    let norm_subj = normalize_subject(&subject);
    let storage = LocalStorage::new(&config.storage_root);
    let mut any_delivered = false;

    for rcpt in recipients {
        let Ok(Some(mailbox_id)) = sqlx::query_scalar::<_, Uuid>("SELECT id FROM mailboxes WHERE LOWER(email_address) = LOWER($1) AND is_active = TRUE LIMIT 1").bind(rcpt).fetch_optional(pool).await else { continue; };
        let folder_slug = resolve_folder_by_filters(pool, mailbox_id, sender, &subject).await;
        let Ok(Some(folder_id)) = sqlx::query_scalar::<_, Uuid>("SELECT id FROM folders WHERE mailbox_id = $1 AND slug = $2 LIMIT 1").bind(mailbox_id).bind(&folder_slug).fetch_optional(pool).await else { continue; };
        let Ok(thread_id) = sqlx::query_scalar::<_, Uuid>("INSERT INTO threads (mailbox_id, subject_normalized, snippet, unread_count) VALUES ($1, $2, $3, 1) RETURNING id").bind(mailbox_id).bind(&norm_subj).bind(&snippet).fetch_one(pool).await else { continue; };

        let obj_id = Uuid::new_v4();
        let Ok(payload) = serde_json::to_vec(&InboundStoredBody { text: body_part.to_string(), html: String::new() }) else { continue; };
        let Ok(enc) = encrypt_at_rest(&config.master_encryption_key, obj_id, &payload) else { continue; };
        if storage.write_encrypted_object("messages", obj_id, &enc.ciphertext).await.is_err() { continue; }
        let uid: i64 = sqlx::query_scalar("UPDATE folders SET uid_next = uid_next + 1 WHERE id = $1 RETURNING uid_next - 1").bind(folder_id).fetch_one(pool).await.unwrap_or(1);

        if let Ok(msg_id) = sqlx::query_scalar::<_, Uuid>("INSERT INTO messages (mailbox_id, thread_id, folder_id, imap_uid, rfc_message_id, subject, snippet, size_bytes, storage_object_uuid, encryption_salt, encryption_nonce) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id")
            .bind(mailbox_id).bind(thread_id).bind(folder_id).bind(uid).bind(&rfc_msg_id).bind(&subject).bind(&snippet).bind(payload.len() as i64).bind(obj_id).bind(&enc.salt).bind(&enc.nonce).fetch_one(pool).await
        {
            let _ = sqlx::query("INSERT INTO message_recipients (message_id, recipient_type, email_address) VALUES ($1, 'from', $2), ($1, 'to', $3)").bind(msg_id).bind(sender).bind(rcpt).execute(pool).await;
            let _ = sqlx::query("INSERT INTO message_headers (message_id, header_name, header_value) VALUES ($1, 'Authentication-Results', $2)").bind(msg_id).bind(format!("{}; spf={spf_status}", config.mail_hostname)).execute(pool).await;
            any_delivered = true;
        }
    }
    any_delivered
}
