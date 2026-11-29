use crate::config::AppConfig;
use crate::mail::crypto::decrypt_at_rest;
use crate::storage::LocalStorage;
use serde::Deserialize;
use sqlx::PgPool;
use tokio::io::{AsyncWrite, AsyncWriteExt};
use uuid::Uuid;

#[derive(Deserialize)]
struct StoredBody {
    text: String,
    html: String,
}

#[derive(sqlx::FromRow)]
struct ImapFetchRow {
    id: Uuid,
    imap_uid: i64,
    subject: String,
    rfc_message_id: String,
    storage_object_uuid: Uuid,
    encryption_salt: Vec<u8>,
    encryption_nonce: Vec<u8>,
}

pub async fn handle_fetch<W: AsyncWrite + Unpin>(
    writer: &mut W,
    pool: &PgPool,
    config: &AppConfig,
    mailbox_id: Uuid,
    folder_id: Uuid,
    is_uid: bool,
    args: &str,
) -> std::io::Result<()> {
    let seq_range = args.split_whitespace().next().unwrap_or("1:*");
    let rows = sqlx::query_as::<_, ImapFetchRow>(
        "SELECT id, imap_uid, subject, rfc_message_id, storage_object_uuid, encryption_salt, encryption_nonce FROM messages WHERE mailbox_id = $1 AND folder_id = $2 ORDER BY imap_uid ASC",
    )
    .bind(mailbox_id)
    .bind(folder_id)
    .fetch_all(pool)
    .await
    .unwrap_or_default();

    let (start, end) = parse_range(seq_range);
    let storage = LocalStorage::new(&config.storage_root);

    for (idx, row) in rows.into_iter().enumerate() {
        let seq = (idx + 1) as i64;
        let target = if is_uid { row.imap_uid } else { seq };
        if target < start || target > end {
            continue;
        }
        let body_text = if let Ok(cipher) = storage.read_encrypted_object("messages", row.storage_object_uuid).await {
            if let Ok(plain) = decrypt_at_rest(&config.master_encryption_key, row.storage_object_uuid, &row.encryption_salt, &row.encryption_nonce, &cipher) {
                serde_json::from_slice::<StoredBody>(&plain)
                    .map(|b| if b.text.is_empty() { b.html } else { b.text })
                    .unwrap_or_default()
            } else { String::new() }
        } else { String::new() };

        let flags: Vec<String> = sqlx::query_scalar("SELECT flag_name FROM message_flags WHERE message_id = $1")
            .bind(row.id)
            .fetch_all(pool)
            .await
            .unwrap_or_default();
        let flags_str = flags.join(" ");
        let raw_rfc = format!("Subject: {}\r\nMessage-ID: {}\r\n\r\n{body_text}", row.subject, row.rfc_message_id);
        let resp = format!(
            "* {seq} FETCH (UID {} FLAGS ({flags_str}) BODY[] {{{}}}\r\n{raw_rfc})\r\n",
            row.imap_uid,
            raw_rfc.len()
        );
        writer.write_all(resp.as_bytes()).await?;
    }
    Ok(())
}

pub async fn handle_store<W: AsyncWrite + Unpin>(
    writer: &mut W,
    pool: &PgPool,
    folder_id: Uuid,
    is_uid: bool,
    args: &str,
) -> std::io::Result<()> {
    let mut parts = args.splitn(3, ' ');
    let target_str = parts.next().unwrap_or("");
    let mode = parts.next().unwrap_or("").to_uppercase();
    let flag_raw = parts.next().unwrap_or("").trim_matches(['(', ')']);
    let Ok(target_num) = target_str.parse::<i64>() else {
        return Ok(());
    };

    let msg_id: Option<Uuid> = if is_uid {
        sqlx::query_scalar("SELECT id FROM messages WHERE folder_id = $1 AND imap_uid = $2 LIMIT 1")
            .bind(folder_id)
            .bind(target_num)
            .fetch_optional(pool)
            .await
            .unwrap_or(None)
    } else {
        sqlx::query_scalar("SELECT id FROM messages WHERE folder_id = $1 ORDER BY imap_uid ASC OFFSET $2 LIMIT 1")
            .bind(folder_id)
            .bind((target_num - 1).max(0))
            .fetch_optional(pool)
            .await
            .unwrap_or(None)
    };

    if let Some(id) = msg_id {
        for flag in flag_raw.split_whitespace() {
            if mode.starts_with('-') {
                let _ = sqlx::query("DELETE FROM message_flags WHERE message_id = $1 AND flag_name = $2")
                    .bind(id)
                    .bind(flag)
                    .execute(pool)
                    .await;
            } else {
                let _ = sqlx::query("INSERT INTO message_flags (message_id, flag_name) VALUES ($1, $2) ON CONFLICT DO NOTHING")
                    .bind(id)
                    .bind(flag)
                    .execute(pool)
                    .await;
            }
        }
        writer.write_all(format!("* {target_num} FETCH (FLAGS ({flag_raw}))\r\n").as_bytes()).await?;
    }
    Ok(())
}

pub async fn handle_search<W: AsyncWrite + Unpin>(
    writer: &mut W,
    pool: &PgPool,
    folder_id: Uuid,
    is_uid: bool,
) -> std::io::Result<()> {
    let ids: Vec<i64> = sqlx::query_scalar("SELECT imap_uid FROM messages WHERE folder_id = $1 ORDER BY imap_uid ASC")
        .bind(folder_id)
        .fetch_all(pool)
        .await
        .unwrap_or_default();
    let nums: Vec<String> = if is_uid {
        ids.into_iter().map(|u| u.to_string()).collect()
    } else {
        (1..=ids.len()).map(|i| i.to_string()).collect()
    };
    writer.write_all(format!("* SEARCH {}\r\n", nums.join(" ")).as_bytes()).await?;
    Ok(())
}

pub async fn handle_move(
    pool: &PgPool,
    mailbox_id: Uuid,
    folder_id: Uuid,
    is_uid: bool,
    args: &str,
) {
    let mut parts = args.splitn(2, ' ');
    let target_str = parts.next().unwrap_or("");
    let dest_slug = parts.next().unwrap_or("").trim_matches('"').to_lowercase();
    let Ok(uid_or_seq) = target_str.parse::<i64>() else { return; };
    let Ok(Some(dest_id)) = sqlx::query_scalar::<_, Uuid>(
        "SELECT id FROM folders WHERE mailbox_id = $1 AND LOWER(slug) = $2 LIMIT 1",
    )
    .bind(mailbox_id)
    .bind(&dest_slug)
    .fetch_optional(pool)
    .await else { return; };

    if is_uid {
        let _ = sqlx::query("UPDATE messages SET folder_id = $1 WHERE folder_id = $2 AND imap_uid = $3")
            .bind(dest_id)
            .bind(folder_id)
            .bind(uid_or_seq)
            .execute(pool)
            .await;
    }
}

fn parse_range(raw: &str) -> (i64, i64) {
    if let Some((a, b)) = raw.split_once(':') {
        let start = a.parse().unwrap_or(1);
        let end = if b == "*" { i64::MAX } else { b.parse().unwrap_or(i64::MAX) };
        (start, end)
    } else {
        let n = raw.parse().unwrap_or(1);
        (n, n)
    }
}
