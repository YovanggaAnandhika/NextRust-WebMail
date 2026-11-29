mod commands;

use crate::config::AppConfig;
use crate::mail::smtp_submission::verify_mailbox_or_app_password;
use crate::mail::tls::load_or_generate_tls_acceptor;
use commands::{handle_fetch, handle_move, handle_search, handle_store};
use sqlx::PgPool;
use std::sync::Arc;
use tokio::io::{AsyncBufReadExt, AsyncRead, AsyncWrite, AsyncWriteExt, BufReader};
use tokio::net::{TcpListener, TcpStream};
use uuid::Uuid;

pub async fn start_listener(addr: String, config: Arc<AppConfig>, pool: PgPool) {
    match TcpListener::bind(&addr).await {
        Ok(listener) => {
            tracing::info!("IMAP4rev1 (143 STARTTLS) berjalan di {addr}");
            loop {
                if let Ok((stream, peer)) = listener.accept().await {
                    let cfg = Arc::clone(&config);
                    let db = pool.clone();
                    tokio::spawn(async move {
                        if let Err(e) = handle_tcp_imap(stream, &cfg, &db).await {
                            tracing::debug!("IMAP session {peer} berakhir: {e}");
                        }
                    });
                }
            }
        }
        Err(e) => tracing::warn!("Gagal bind IMAP {addr}: {e}"),
    }
}

pub async fn start_imaps_listener(addr: String, config: Arc<AppConfig>, pool: PgPool) {
    let Ok(acceptor) = load_or_generate_tls_acceptor(&pool, &config.mail_hostname).await else {
        tracing::warn!("Gagal memuat sertifikat TLS untuk IMAPS {addr}");
        return;
    };
    match TcpListener::bind(&addr).await {
        Ok(listener) => {
            tracing::info!("IMAPS (993 Implicit TLS) berjalan di {addr}");
            loop {
                if let Ok((stream, peer)) = listener.accept().await {
                    let acc = acceptor.clone();
                    let cfg = Arc::clone(&config);
                    let db = pool.clone();
                    tokio::spawn(async move {
                        if let Ok(tls) = acc.accept(stream).await {
                            if let Err(e) = handle_imap_stream(BufReader::new(tls), &cfg, &db).await {
                                tracing::debug!("IMAPS {peer} berakhir: {e}");
                            }
                        }
                    });
                }
            }
        }
        Err(e) => tracing::warn!("Gagal bind IMAPS {addr}: {e}"),
    }
}

async fn handle_tcp_imap(stream: TcpStream, config: &AppConfig, pool: &PgPool) -> std::io::Result<()> {
    let mut reader = BufReader::new(stream);
    reader.get_mut().write_all(b"* OK [CAPABILITY IMAP4rev1 STARTTLS IDLE UIDPLUS MOVE] DKAMAIL IMAP4 ready\r\n").await?;
    let mut line = String::new();
    if reader.read_line(&mut line).await? == 0 { return Ok(()); }
    let mut parts = line.trim().splitn(3, ' ');
    let tag = parts.next().unwrap_or("*");
    let cmd = parts.next().unwrap_or("").to_uppercase();
    if cmd == "STARTTLS" {
        if let Ok(acceptor) = load_or_generate_tls_acceptor(pool, &config.mail_hostname).await {
            reader.get_mut().write_all(format!("{tag} OK Begin TLS negotiation\r\n").as_bytes()).await?;
            let tls = acceptor.accept(reader.into_inner()).await?;
            return run_imap_loop(BufReader::new(tls), config, pool).await;
        }
    }
    process_imap_command(&mut reader, &line, config, pool, &mut None, &mut None).await?;
    run_imap_loop(reader, config, pool).await
}

async fn handle_imap_stream<S: AsyncRead + AsyncWrite + Unpin>(
    mut reader: BufReader<S>,
    config: &AppConfig,
    pool: &PgPool,
) -> std::io::Result<()> {
    reader.get_mut().write_all(b"* OK [CAPABILITY IMAP4rev1 IDLE UIDPLUS MOVE] DKAMAIL IMAPS ready\r\n").await?;
    run_imap_loop(reader, config, pool).await
}

async fn run_imap_loop<S: AsyncRead + AsyncWrite + Unpin>(
    mut reader: BufReader<S>,
    config: &AppConfig,
    pool: &PgPool,
) -> std::io::Result<()> {
    let mut mailbox_id: Option<Uuid> = None;
    let mut folder_id: Option<Uuid> = None;
    let mut line = String::new();
    while reader.read_line(&mut line).await? > 0 {
        let should_exit = process_imap_command(&mut reader, &line, config, pool, &mut mailbox_id, &mut folder_id).await?;
        line.clear();
        if should_exit { break; }
    }
    Ok(())
}

async fn process_imap_command<S: AsyncRead + AsyncWrite + Unpin>(
    reader: &mut BufReader<S>,
    raw_line: &str,
    config: &AppConfig,
    pool: &PgPool,
    mailbox_id: &mut Option<Uuid>,
    folder_id: &mut Option<Uuid>,
) -> std::io::Result<bool> {
    let mut parts = raw_line.trim().splitn(3, ' ');
    let tag = parts.next().unwrap_or("*");
    let cmd = parts.next().unwrap_or("").to_uppercase();
    let rest = parts.next().unwrap_or("");
    let w = reader.get_mut();

    match cmd.as_str() {
        "CAPABILITY" => {
            w.write_all(b"* CAPABILITY IMAP4rev1 IDLE UIDPLUS MOVE\r\n").await?;
            w.write_all(format!("{tag} OK CAPABILITY completed\r\n").as_bytes()).await?;
        }
        "LOGIN" => {
            let creds: Vec<&str> = rest.split_whitespace().collect();
            let user = creds.first().copied().unwrap_or("").trim_matches('"');
            let pass = creds.get(1).copied().unwrap_or("").trim_matches('"');
            if verify_mailbox_or_app_password(pool, user, pass).await {
                *mailbox_id = sqlx::query_scalar("SELECT id FROM mailboxes WHERE LOWER(email_address) = LOWER($1) LIMIT 1").bind(user).fetch_optional(pool).await.unwrap_or(None);
                w.write_all(format!("{tag} OK LOGIN completed\r\n").as_bytes()).await?;
            } else {
                w.write_all(format!("{tag} NO LOGIN failed\r\n").as_bytes()).await?;
            }
        }
        "SELECT" | "EXAMINE" => {
            let slug = rest.trim_matches('"').to_lowercase();
            if let Some(mb) = *mailbox_id {
                *folder_id = sqlx::query_scalar("SELECT id FROM folders WHERE mailbox_id = $1 AND LOWER(slug) = $2 LIMIT 1").bind(mb).bind(&slug).fetch_optional(pool).await.unwrap_or(None);
            }
            let count: i64 = if let Some(fid) = *folder_id {
                sqlx::query_scalar("SELECT COUNT(*) FROM messages WHERE folder_id = $1").bind(fid).fetch_one(pool).await.unwrap_or(0)
            } else { 0 };
            w.write_all(format!("* {count} EXISTS\r\n* 0 RECENT\r\n").as_bytes()).await?;
            w.write_all(format!("{tag} OK [READ-WRITE] {cmd} completed\r\n").as_bytes()).await?;
        }
        "LIST" | "LSUB" => {
            w.write_all(b"* LIST (\\HasNoChildren) \"/\" \"INBOX\"\r\n* LIST (\\Sent) \"/\" \"Sent\"\r\n* LIST (\\Drafts) \"/\" \"Drafts\"\r\n* LIST (\\Junk) \"/\" \"Spam\"\r\n* LIST (\\Trash) \"/\" \"Trash\"\r\n* LIST (\\Archive) \"/\" \"Archive\"\r\n").await?;
            w.write_all(format!("{tag} OK {cmd} completed\r\n").as_bytes()).await?;
        }
        "UID" => {
            let mut sub = rest.splitn(2, ' ');
            let sub_cmd = sub.next().unwrap_or("").to_uppercase();
            let sub_rest = sub.next().unwrap_or("");
            if let (Some(mb), Some(fid)) = (*mailbox_id, *folder_id) {
                match sub_cmd.as_str() {
                    "FETCH" => handle_fetch(w, pool, config, mb, fid, true, sub_rest).await?,
                    "STORE" => handle_store(w, pool, fid, true, sub_rest).await?,
                    "SEARCH" => handle_search(w, pool, fid, true).await?,
                    "MOVE" | "COPY" => handle_move(pool, mb, fid, true, sub_rest).await,
                    _ => {}
                }
            }
            w.write_all(format!("{tag} OK UID {sub_cmd} completed\r\n").as_bytes()).await?;
        }
        "FETCH" => {
            if let (Some(mb), Some(fid)) = (*mailbox_id, *folder_id) { handle_fetch(w, pool, config, mb, fid, false, rest).await?; }
            w.write_all(format!("{tag} OK FETCH completed\r\n").as_bytes()).await?;
        }
        "STORE" => {
            if let Some(fid) = *folder_id { handle_store(w, pool, fid, false, rest).await?; }
            w.write_all(format!("{tag} OK STORE completed\r\n").as_bytes()).await?;
        }
        "SEARCH" => {
            if let Some(fid) = *folder_id { handle_search(w, pool, fid, false).await?; }
            w.write_all(format!("{tag} OK SEARCH completed\r\n").as_bytes()).await?;
        }
        "NOOP" => w.write_all(format!("{tag} OK NOOP completed\r\n").as_bytes()).await?,
        "IDLE" => {
            w.write_all(b"+ idling\r\n").await?;
            w.write_all(format!("{tag} OK IDLE terminated\r\n").as_bytes()).await?;
        }
        "LOGOUT" => {
            w.write_all(b"* BYE DKAMAIL IMAP4 logging out\r\n").await?;
            w.write_all(format!("{tag} OK LOGOUT completed\r\n").as_bytes()).await?;
            return Ok(true);
        }
        _ => w.write_all(format!("{tag} BAD Unknown command\r\n").as_bytes()).await?,
    }
    Ok(false)
}
