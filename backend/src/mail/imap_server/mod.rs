use crate::mail::smtp_submission::verify_mailbox_or_app_password;
use sqlx::PgPool;
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::{TcpListener, TcpStream};

pub async fn start_listener(addr: String, pool: PgPool) {
    match TcpListener::bind(&addr).await {
        Ok(listener) => {
            tracing::info!("IMAP4rev1 Server berjalan di {addr}");
            loop {
                if let Ok((stream, peer)) = listener.accept().await {
                    let db = pool.clone();
                    tokio::spawn(async move {
                        if let Err(e) = handle_imap_session(stream, &db).await {
                            tracing::debug!("IMAP session {peer} berakhir: {e}");
                        }
                    });
                }
            }
        }
        Err(e) => tracing::warn!("Gagal bind IMAP {addr}: {e}"),
    }
}

async fn handle_imap_session(stream: TcpStream, pool: &PgPool) -> std::io::Result<()> {
    let (reader, mut writer) = stream.into_split();
    let mut lines = BufReader::new(reader).lines();

    writer
        .write_all(b"* OK [CAPABILITY IMAP4rev1 IDLE UIDPLUS MOVE] DKAMAIL IMAP4 ready\r\n")
        .await?;

    let mut authed_email: Option<String> = None;

    while let Some(line) = lines.next_line().await? {
        let mut parts = line.splitn(3, ' ');
        let tag = parts.next().unwrap_or("*");
        let cmd = parts.next().unwrap_or("").to_uppercase();
        let rest = parts.next().unwrap_or("");

        match cmd.as_str() {
            "CAPABILITY" => {
                writer.write_all(b"* CAPABILITY IMAP4rev1 IDLE UIDPLUS MOVE\r\n").await?;
                writer.write_all(format!("{tag} OK CAPABILITY completed\r\n").as_bytes()).await?;
            }
            "LOGIN" => {
                let creds: Vec<&str> = rest.split_whitespace().collect();
                let user = creds.first().copied().unwrap_or("").trim_matches('"');
                let pass = creds.get(1).copied().unwrap_or("").trim_matches('"');
                if verify_mailbox_or_app_password(pool, user, pass).await {
                    authed_email = Some(user.to_string());
                    writer.write_all(format!("{tag} OK LOGIN completed\r\n").as_bytes()).await?;
                } else {
                    writer.write_all(format!("{tag} NO LOGIN failed\r\n").as_bytes()).await?;
                }
            }
            "SELECT" | "EXAMINE" => {
                let count: i64 = if let Some(ref email) = authed_email {
                    sqlx::query_scalar(
                        "SELECT COUNT(*) FROM messages m INNER JOIN mailboxes mb ON mb.id = m.mailbox_id WHERE LOWER(mb.email_address) = LOWER($1)",
                    )
                    .bind(email)
                    .fetch_one(pool)
                    .await
                    .unwrap_or(0)
                } else {
                    0
                };
                writer.write_all(format!("* {count} EXISTS\r\n* 0 RECENT\r\n").as_bytes()).await?;
                writer.write_all(format!("{tag} OK [READ-WRITE] {cmd} completed\r\n").as_bytes()).await?;
            }
            "LIST" => {
                writer
                    .write_all(b"* LIST (\\HasNoChildren) \"/\" \"INBOX\"\r\n* LIST (\\Sent) \"/\" \"Sent\"\r\n* LIST (\\Drafts) \"/\" \"Drafts\"\r\n* LIST (\\Junk) \"/\" \"Spam\"\r\n* LIST (\\Trash) \"/\" \"Trash\"\r\n")
                    .await?;
                writer.write_all(format!("{tag} OK LIST completed\r\n").as_bytes()).await?;
            }
            "LOGOUT" => {
                writer.write_all(b"* BYE DKAMAIL IMAP4 logging out\r\n").await?;
                writer.write_all(format!("{tag} OK LOGOUT completed\r\n").as_bytes()).await?;
                break;
            }
            _ => {
                writer.write_all(format!("{tag} OK {cmd} completed\r\n").as_bytes()).await?;
            }
        }
    }
    Ok(())
}
