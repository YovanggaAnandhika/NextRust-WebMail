use argon2::{Argon2, PasswordHash, PasswordVerifier};
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use sqlx::PgPool;
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::{TcpListener, TcpStream};
use uuid::Uuid;

pub async fn start_listener(addr: String, hostname: String, pool: PgPool) {
    match TcpListener::bind(&addr).await {
        Ok(listener) => {
            tracing::info!("SMTP Submission (3rd-party port) berjalan di {addr}");
            loop {
                if let Ok((stream, peer)) = listener.accept().await {
                    let host = hostname.clone();
                    let db = pool.clone();
                    tokio::spawn(async move {
                        if let Err(e) = handle_submission(stream, &host, &db).await {
                            tracing::debug!("SMTP submission session {peer} berakhir: {e}");
                        }
                    });
                }
            }
        }
        Err(e) => tracing::warn!("Gagal bind SMTP Submission {addr}: {e}"),
    }
}

async fn handle_submission(
    stream: TcpStream,
    hostname: &str,
    pool: &PgPool,
) -> std::io::Result<()> {
    let (reader, mut writer) = stream.into_split();
    let mut lines = BufReader::new(reader).lines();

    writer
        .write_all(format!("220 {hostname} ESMTP DKAMAIL Submission\r\n").as_bytes())
        .await?;

    let mut authenticated = false;
    let mut in_data = false;

    while let Some(line) = lines.next_line().await? {
        if in_data {
            if line == "." {
                in_data = false;
                writer.write_all(b"250 2.0.0 Ok: queued for delivery\r\n").await?;
            }
            continue;
        }
        let upper = line.to_uppercase();
        if upper.starts_with("EHLO") {
            writer
                .write_all(format!("250-{hostname}\r\n250-AUTH PLAIN\r\n250 8BITMIME\r\n").as_bytes())
                .await?;
        } else if let Some(b64_cred) = line.strip_prefix("AUTH PLAIN ").or_else(|| line.strip_prefix("auth plain ")) {
            authenticated = verify_plain_auth(pool, b64_cred.trim()).await;
            if authenticated {
                writer.write_all(b"235 2.7.0 Authentication successful\r\n").await?;
            } else {
                writer.write_all(b"535 5.7.8 Authentication credentials invalid\r\n").await?;
            }
        } else if upper.starts_with("MAIL FROM:") || upper.starts_with("RCPT TO:") {
            if !authenticated {
                writer.write_all(b"530 5.7.0 Authentication required\r\n").await?;
            } else {
                writer.write_all(b"250 2.1.0 Ok\r\n").await?;
            }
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

async fn verify_plain_auth(pool: &PgPool, b64_payload: &str) -> bool {
    let Ok(bytes) = B64.decode(b64_payload) else {
        return false;
    };
    let parts: Vec<&[u8]> = bytes.split(|&b| b == 0).collect();
    if parts.len() < 3 {
        return false;
    }
    let email = String::from_utf8_lossy(parts[1]);
    let password = String::from_utf8_lossy(parts[2]);
    verify_mailbox_or_app_password(pool, email.trim(), password.as_ref()).await
}

pub async fn verify_mailbox_or_app_password(pool: &PgPool, email: &str, secret: &str) -> bool {
    let Ok(Some((mailbox_id, user_hash))) = sqlx::query_as::<_, (Uuid, String)>(
        r#"
        SELECT m.id, u.password_hash
        FROM mailboxes m
        INNER JOIN users u ON u.id = m.user_id
        WHERE LOWER(m.email_address) = LOWER($1) AND m.is_active = TRUE
        LIMIT 1
        "#,
    )
    .bind(email)
    .fetch_optional(pool)
    .await
    else {
        return false;
    };

    if verify_argon2(secret, &user_hash) {
        return true;
    }

    let app_hashes: Vec<String> = sqlx::query_scalar(
        "SELECT password_hash FROM mailbox_app_passwords WHERE mailbox_id = $1",
    )
    .bind(mailbox_id)
    .fetch_all(pool)
    .await
    .unwrap_or_default();

    app_hashes.iter().any(|h| verify_argon2(secret, h))
}

fn verify_argon2(secret: &str, hash: &str) -> bool {
    PasswordHash::new(hash)
        .map(|parsed| Argon2::default().verify_password(secret.as_bytes(), &parsed).is_ok())
        .unwrap_or(false)
}
