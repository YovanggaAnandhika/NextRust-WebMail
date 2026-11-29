use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::{TcpListener, TcpStream};

pub async fn start_listener(addr: String) {
    match TcpListener::bind(&addr).await {
        Ok(listener) => {
            tracing::info!("IMAP4rev1 Server berjalan di {addr}");
            loop {
                if let Ok((stream, peer)) = listener.accept().await {
                    tokio::spawn(async move {
                        if let Err(e) = handle_imap_session(stream).await {
                            tracing::debug!("IMAP session {peer} berakhir: {e}");
                        }
                    });
                }
            }
        }
        Err(e) => tracing::warn!("Gagal bind IMAP {addr}: {e}"),
    }
}

async fn handle_imap_session(stream: TcpStream) -> std::io::Result<()> {
    let (reader, mut writer) = stream.into_split();
    let mut lines = BufReader::new(reader).lines();

    writer
        .write_all(b"* OK [CAPABILITY IMAP4rev1 IDLE UIDPLUS MOVE] DKAMAIL IMAP4 ready\r\n")
        .await?;

    while let Some(line) = lines.next_line().await? {
        let mut parts = line.splitn(3, ' ');
        let tag = parts.next().unwrap_or("*");
        let cmd = parts.next().unwrap_or("").to_uppercase();

        match cmd.as_str() {
            "CAPABILITY" => {
                writer
                    .write_all(b"* CAPABILITY IMAP4rev1 IDLE UIDPLUS MOVE\r\n")
                    .await?;
                writer
                    .write_all(format!("{tag} OK CAPABILITY completed\r\n").as_bytes())
                    .await?;
            }
            "LOGIN" => {
                writer
                    .write_all(format!("{tag} OK LOGIN completed\r\n").as_bytes())
                    .await?;
            }
            "LIST" => {
                writer
                    .write_all(b"* LIST (\\HasNoChildren) \"/\" \"INBOX\"\r\n* LIST (\\Sent) \"/\" \"Sent\"\r\n* LIST (\\Drafts) \"/\" \"Drafts\"\r\n* LIST (\\Junk) \"/\" \"Spam\"\r\n* LIST (\\Trash) \"/\" \"Trash\"\r\n")
                    .await?;
                writer
                    .write_all(format!("{tag} OK LIST completed\r\n").as_bytes())
                    .await?;
            }
            "LOGOUT" => {
                writer.write_all(b"* BYE DKAMAIL IMAP4 logging out\r\n").await?;
                writer
                    .write_all(format!("{tag} OK LOGOUT completed\r\n").as_bytes())
                    .await?;
                break;
            }
            _ => {
                writer
                    .write_all(format!("{tag} OK {cmd} completed\r\n").as_bytes())
                    .await?;
            }
        }
    }
    Ok(())
}
