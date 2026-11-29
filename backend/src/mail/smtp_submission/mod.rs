use crate::config::AppConfig;
use crate::mail::crypto::encrypt_at_rest;
use crate::mail::mime::{extract_snippet, normalize_subject};
use crate::mail::tls::load_or_generate_tls_acceptor;
use crate::storage::LocalStorage;
use argon2::{Argon2, PasswordHash, PasswordVerifier};
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use serde::Serialize;
use sqlx::PgPool;
use std::sync::Arc;
use tokio::io::{AsyncBufReadExt, AsyncRead, AsyncWrite, AsyncWriteExt, BufReader};
use tokio::net::{TcpListener, TcpStream};
use uuid::Uuid;

#[derive(Serialize)]
struct SubmittedBody {
    text: String,
    html: String,
}

pub async fn start_listener(addr: String, config: Arc<AppConfig>, pool: PgPool) {
    match TcpListener::bind(&addr).await {
        Ok(listener) => {
            tracing::info!("SMTP Submission (587 STARTTLS) berjalan di {addr}");
            loop {
                if let Ok((stream, peer)) = listener.accept().await {
                    let cfg = Arc::clone(&config);
                    let db = pool.clone();
                    tokio::spawn(async move {
                        if let Err(e) = handle_tcp_submission(stream, &cfg, &db).await {
                            tracing::debug!("SMTP submission {peer} berakhir: {e}");
                        }
                    });
                }
            }
        }
        Err(e) => tracing::warn!("Gagal bind SMTP Submission {addr}: {e}"),
    }
}

pub async fn start_smtps_listener(addr: String, config: Arc<AppConfig>, pool: PgPool) {
    let Ok(acceptor) = load_or_generate_tls_acceptor(&pool, &config.mail_hostname).await else {
        tracing::warn!("Gagal memuat sertifikat TLS untuk SMTPS {addr}");
        return;
    };
    match TcpListener::bind(&addr).await {
        Ok(listener) => {
            tracing::info!("SMTPS (465 Implicit TLS) berjalan di {addr}");
            loop {
                if let Ok((stream, peer)) = listener.accept().await {
                    let acc = acceptor.clone();
                    let cfg = Arc::clone(&config);
                    let db = pool.clone();
                    tokio::spawn(async move {
                        if let Ok(tls) = acc.accept(stream).await {
                            let mut reader = BufReader::new(tls);
                            let _ = reader.get_mut().write_all(format!("220 {} ESMTP DKAMAIL SMTPS\r\n", cfg.mail_hostname).as_bytes()).await;
                            if let Err(e) = run_submission_loop(reader, &cfg, &db).await {
                                tracing::debug!("SMTPS {peer} berakhir: {e}");
                            }
                        }
                    });
                }
            }
        }
        Err(e) => tracing::warn!("Gagal bind SMTPS {addr}: {e}"),
    }
}

async fn handle_tcp_submission(stream: TcpStream, config: &AppConfig, pool: &PgPool) -> std::io::Result<()> {
    let mut reader = BufReader::new(stream);
    reader.get_mut().write_all(format!("220 {} ESMTP DKAMAIL Submission\r\n", config.mail_hostname).as_bytes()).await?;
    let mut line = String::new();
    if reader.read_line(&mut line).await? == 0 { return Ok(()); }
    if line.trim().to_uppercase().starts_with("EHLO") {
        reader.get_mut().write_all(format!("250-{}\r\n250-STARTTLS\r\n250-AUTH PLAIN\r\n250 8BITMIME\r\n", config.mail_hostname).as_bytes()).await?;
        line.clear();
        if reader.read_line(&mut line).await? == 0 { return Ok(()); }
        if line.trim().eq_ignore_ascii_case("STARTTLS") {
            if let Ok(acceptor) = load_or_generate_tls_acceptor(pool, &config.mail_hostname).await {
                reader.get_mut().write_all(b"220 2.0.0 Ready to start TLS\r\n").await?;
                let tls = acceptor.accept(reader.into_inner()).await?;
                return run_submission_loop(BufReader::new(tls), config, pool).await;
            }
        }
    }
    run_submission_loop(reader, config, pool).await
}

async fn run_submission_loop<S: AsyncRead + AsyncWrite + Unpin>(
    mut reader: BufReader<S>,
    config: &AppConfig,
    pool: &PgPool,
) -> std::io::Result<()> {
    let mut authed_email: Option<String> = None;
    let mut rcpt_to: Vec<String> = Vec::new();
    let mut raw_data = Vec::<String>::new();
    let mut in_data = false;
    let mut line = String::new();

    while reader.read_line(&mut line).await? > 0 {
        let trimmed = line.trim_end_matches(['\r', '\n']);
        if in_data {
            if trimmed == "." {
                in_data = false;
                let ok = if let Some(ref sender) = authed_email {
                    persist_and_queue(pool, config, sender, &rcpt_to, &raw_data.join("\n")).await
                } else { false };
                raw_data.clear();
                let reply = if ok { b"250 2.0.0 Ok: queued for delivery\r\n".as_slice() } else { b"451 4.3.0 Failed to queue\r\n".as_slice() };
                reader.get_mut().write_all(reply).await?;
            } else {
                raw_data.push(trimmed.strip_prefix("..").unwrap_or(trimmed).to_string());
            }
        } else {
            let upper = trimmed.to_uppercase();
            if upper.starts_with("EHLO") {
                reader.get_mut().write_all(format!("250-{}\r\n250-AUTH PLAIN\r\n250 8BITMIME\r\n", config.mail_hostname).as_bytes()).await?;
            } else if let Some(b64_cred) = trimmed.strip_prefix("AUTH PLAIN ").or_else(|| trimmed.strip_prefix("auth plain ")) {
                if let Some(email) = verify_plain_auth(pool, b64_cred.trim()).await {
                    authed_email = Some(email);
                    reader.get_mut().write_all(b"235 2.7.0 Authentication successful\r\n").await?;
                } else {
                    reader.get_mut().write_all(b"535 5.7.8 Authentication credentials invalid\r\n").await?;
                }
            } else if upper.starts_with("MAIL FROM:") {
                if authed_email.is_none() { reader.get_mut().write_all(b"530 5.7.0 Authentication required\r\n").await?; }
                else { rcpt_to.clear(); reader.get_mut().write_all(b"250 2.1.0 Ok\r\n").await?; }
            } else if upper.starts_with("RCPT TO:") {
                if authed_email.is_none() { reader.get_mut().write_all(b"530 5.7.0 Authentication required\r\n").await?; }
                else {
                    let addr = trimmed[8..].trim().trim_matches(['<', '>']).to_lowercase();
                    if !addr.is_empty() { rcpt_to.push(addr); }
                    reader.get_mut().write_all(b"250 2.1.5 Ok\r\n").await?;
                }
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
        line.clear();
    }
    Ok(())
}

async fn persist_and_queue(pool: &PgPool, config: &AppConfig, sender: &str, recipients: &[String], raw_mime: &str) -> bool {
    if recipients.is_empty() { return false; }
    let Ok(Some(mailbox_id)) = sqlx::query_scalar::<_, Uuid>("SELECT id FROM mailboxes WHERE LOWER(email_address) = LOWER($1) LIMIT 1").bind(sender).fetch_optional(pool).await else { return false; };
    let Ok(Some(sent_id)) = sqlx::query_scalar::<_, Uuid>("SELECT id FROM folders WHERE mailbox_id = $1 AND slug = 'sent' LIMIT 1").bind(mailbox_id).fetch_optional(pool).await else { return false; };
    let (headers_part, body_part) = raw_mime.split_once("\n\n").unwrap_or(("", raw_mime));
    let subject = headers_part.lines().find(|l| l.to_lowercase().starts_with("subject:")).map(|l| l[8..].trim().to_string()).unwrap_or_else(|| "(Tanpa Subjek)".into());
    let snippet = extract_snippet(body_part, 140);
    let norm_subj = normalize_subject(&subject);
    let Ok(thread_id) = sqlx::query_scalar::<_, Uuid>("INSERT INTO threads (mailbox_id, subject_normalized, snippet, unread_count) VALUES ($1, $2, $3, 0) RETURNING id").bind(mailbox_id).bind(&norm_subj).bind(&snippet).fetch_one(pool).await else { return false; };
    let obj_id = Uuid::new_v4();
    let Ok(payload) = serde_json::to_vec(&SubmittedBody { text: body_part.to_string(), html: String::new() }) else { return false; };
    let Ok(enc) = encrypt_at_rest(&config.master_encryption_key, obj_id, &payload) else { return false; };
    if LocalStorage::new(&config.storage_root).write_encrypted_object("messages", obj_id, &enc.ciphertext).await.is_err() { return false; };
    let uid: i64 = sqlx::query_scalar("UPDATE folders SET uid_next = uid_next + 1 WHERE id = $1 RETURNING uid_next - 1").bind(sent_id).fetch_one(pool).await.unwrap_or(1);
    let Ok(msg_id) = sqlx::query_scalar::<_, Uuid>("INSERT INTO messages (mailbox_id, thread_id, folder_id, imap_uid, rfc_message_id, subject, snippet, size_bytes, storage_object_uuid, encryption_salt, encryption_nonce) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id")
        .bind(mailbox_id).bind(thread_id).bind(sent_id).bind(uid).bind(format!("<{}@{}>", Uuid::new_v4(), config.mail_hostname)).bind(&subject).bind(&snippet).bind(payload.len() as i64).bind(obj_id).bind(&enc.salt).bind(&enc.nonce).fetch_one(pool).await else { return false; };
    let _ = sqlx::query("INSERT INTO message_recipients (message_id, recipient_type, email_address) VALUES ($1, 'from', $2)").bind(msg_id).bind(sender).execute(pool).await;
    for rcpt in recipients {
        let _ = sqlx::query("INSERT INTO message_recipients (message_id, recipient_type, email_address) VALUES ($1, 'to', $2)").bind(msg_id).bind(rcpt).execute(pool).await;
        let _ = sqlx::query("INSERT INTO outbound_queue (message_id, sender_address, recipient_address) VALUES ($1, $2, $3)").bind(msg_id).bind(sender).bind(rcpt).execute(pool).await;
    }
    true
}

async fn verify_plain_auth(pool: &PgPool, b64_payload: &str) -> Option<String> {
    let bytes = B64.decode(b64_payload).ok()?;
    let parts: Vec<&[u8]> = bytes.split(|&b| b == 0).collect();
    if parts.len() < 3 { return None; }
    let email = String::from_utf8_lossy(parts[1]).trim().to_string();
    let password = String::from_utf8_lossy(parts[2]);
    verify_mailbox_or_app_password(pool, &email, password.as_ref()).await.then_some(email)
}

pub async fn verify_mailbox_or_app_password(pool: &PgPool, email: &str, secret: &str) -> bool {
    let Ok(Some((mailbox_id, user_hash))) = sqlx::query_as::<_, (Uuid, String)>("SELECT m.id, u.password_hash FROM mailboxes m INNER JOIN users u ON u.id = m.user_id WHERE LOWER(m.email_address) = LOWER($1) AND m.is_active = TRUE LIMIT 1").bind(email).fetch_optional(pool).await else { return false; };
    if verify_argon2(secret, &user_hash) { return true; }
    let app_hashes: Vec<String> = sqlx::query_scalar("SELECT password_hash FROM mailbox_app_passwords WHERE mailbox_id = $1").bind(mailbox_id).fetch_all(pool).await.unwrap_or_default();
    app_hashes.iter().any(|h| verify_argon2(secret, h))
}

fn verify_argon2(secret: &str, hash: &str) -> bool {
    PasswordHash::new(hash).map(|parsed| Argon2::default().verify_password(secret.as_bytes(), &parsed).is_ok()).unwrap_or(false)
}
