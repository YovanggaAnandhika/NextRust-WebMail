use crate::config::AppConfig;
use crate::error::{AppError, AppResult};
use crate::mail::crypto::decrypt_at_rest;
use crate::mail::dkim::build_dkim_signature_header;
use crate::storage::LocalStorage;
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use chrono::Utc;
use serde::Deserialize;
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Deserialize)]
struct StoredBody {
    text: String,
    html: String,
}

pub async fn build_signed_mime(
    pool: &PgPool,
    config: &AppConfig,
    message_id: Uuid,
    sender: &str,
    recipient: &str,
) -> AppResult<String> {
    let msg: (String, String, Uuid, Vec<u8>, Vec<u8>) = sqlx::query_as(
        "SELECT rfc_message_id, subject, storage_object_uuid, encryption_salt, encryption_nonce FROM messages WHERE id = $1",
    )
    .bind(message_id)
    .fetch_one(pool)
    .await?;

    let storage = LocalStorage::new(&config.storage_root);
    let cipher = storage.read_encrypted_object("messages", msg.2).await?;
    let plain = decrypt_at_rest(&config.master_encryption_key, msg.2, &msg.3, &msg.4, &cipher)?;
    let body: StoredBody =
        serde_json::from_slice(&plain).map_err(|e| AppError::Internal(e.to_string()))?;

    let date_hdr = Utc::now().to_rfc2822();
    let boundary = format!("----=_DKAMAIL_{}", Uuid::new_v4().simple());
    let mime_body = if body.html.trim().is_empty() {
        format!("{}\r\n", body.text)
    } else {
        format!(
            "--{boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n{}\r\n--{boundary}\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n{}\r\n--{boundary}--\r\n",
            body.text, body.html
        )
    };

    let content_type = if body.html.trim().is_empty() {
        "text/plain; charset=UTF-8".to_string()
    } else {
        format!("multipart/alternative; boundary=\"{boundary}\"")
    };

    let headers = format!(
        "From: <{sender}>\r\nTo: <{recipient}>\r\nSubject: {}\r\nDate: {date_hdr}\r\nMessage-ID: {}\r\nMIME-Version: 1.0\r\nContent-Type: {content_type}",
        msg.1, msg.0
    );

    let canonical = format!(
        "from:<{sender}>\r\nto:<{recipient}>\r\nsubject:{}\r\ndate:{date_hdr}",
        msg.1
    );

    let sender_domain = sender.split('@').nth(1).unwrap_or("");
    let dkim_hdr = sign_if_domain_has_key(pool, config, sender_domain, &canonical, &mime_body).await;

    Ok(match dkim_hdr {
        Some(sig) => format!("{sig}\r\n{headers}\r\n\r\n{mime_body}"),
        None => format!("{headers}\r\n\r\n{mime_body}"),
    })
}

async fn sign_if_domain_has_key(
    pool: &PgPool,
    config: &AppConfig,
    domain: &str,
    canonical: &str,
    body: &str,
) -> Option<String> {
    let row: (Uuid, String, String) = sqlx::query_as(
        "SELECT d.id, k.selector, k.encrypted_private_key FROM domains d INNER JOIN domain_dkim_keys k ON k.domain_id = d.id WHERE LOWER(d.name) = LOWER($1) AND k.is_active = TRUE ORDER BY k.created_at DESC LIMIT 1",
    )
    .bind(domain)
    .fetch_optional(pool)
    .await
    .ok()??;

    let parts: Vec<&str> = row.2.split(':').collect();
    if parts.len() != 3 {
        return None;
    }
    let salt = B64.decode(parts[0]).ok()?;
    let nonce = B64.decode(parts[1]).ok()?;
    let cipher = B64.decode(parts[2]).ok()?;
    let pem_bytes = decrypt_at_rest(&config.master_encryption_key, row.0, &salt, &nonce, &cipher).ok()?;
    let pem = String::from_utf8(pem_bytes).ok()?;

    build_dkim_signature_header(domain, &row.1, &pem, canonical, body).ok()
}
