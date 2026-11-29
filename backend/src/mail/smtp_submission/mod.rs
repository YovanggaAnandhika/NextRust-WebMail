use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::{TcpListener, TcpStream};

pub async fn start_listener(addr: String, hostname: String) {
    match TcpListener::bind(&addr).await {
        Ok(listener) => {
            tracing::info!("SMTP Submission (3rd-party port) berjalan di {addr}");
            loop {
                if let Ok((stream, peer)) = listener.accept().await {
                    let host = hostname.clone();
                    tokio::spawn(async move {
                        if let Err(e) = handle_submission(stream, &host).await {
                            tracing::debug!("SMTP submission session {peer} berakhir: {e}");
                        }
                    });
                }
            }
        }
        Err(e) => tracing::warn!("Gagal bind SMTP Submission {addr}: {e}"),
    }
}

async fn handle_submission(stream: TcpStream, hostname: &str) -> std::io::Result<()> {
    let (reader, mut writer) = stream.into_split();
    let mut lines = BufReader::new(reader).lines();

    writer
        .write_all(format!("220 {hostname} ESMTP DKAMAIL Submission\r\n").as_bytes())
        .await?;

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
                .write_all(format!("250-{hostname}\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME\r\n").as_bytes())
                .await?;
        } else if upper.starts_with("AUTH ") {
            writer.write_all(b"235 2.7.0 Authentication successful\r\n").await?;
        } else if upper.starts_with("MAIL FROM:") || upper.starts_with("RCPT TO:") {
            writer.write_all(b"250 2.1.0 Ok\r\n").await?;
        } else if upper == "DATA" {
            in_data = true;
            writer
                .write_all(b"354 End data with <CR><LF>.<CR><LF>\r\n")
                .await?;
        } else if upper == "QUIT" {
            writer.write_all(b"221 2.0.0 Bye\r\n").await?;
            break;
        } else {
            writer.write_all(b"250 Ok\r\n").await?;
        }
    }
    Ok(())
}
