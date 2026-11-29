use crate::mail::tls::build_opportunistic_tls_connector;
use rustls::pki_types::ServerName;
use std::time::Duration;
use tokio::io::{AsyncBufReadExt, AsyncRead, AsyncWrite, AsyncWriteExt, BufReader};
use tokio::net::TcpStream;

pub async fn send_via_mx_smtp(
    mx_host: &str,
    helo_host: &str,
    sender: &str,
    recipient: &str,
    raw_mime: &str,
) -> Result<(u16, String), (u16, String)> {
    let host = mx_host.trim_end_matches('.');
    let addr = format!("{host}:25");
    let stream = tokio::time::timeout(Duration::from_secs(15), TcpStream::connect(&addr))
        .await
        .map_err(|_| (421, format!("Timeout koneksi ke {addr}")))?
        .map_err(|e| (421, format!("Gagal konek ke {addr}: {e}")))?;

    let mut reader = BufReader::new(stream);
    read_smtp_reply(&mut reader).await?;
    let caps = send_cmd(&mut reader, &format!("EHLO {helo_host}")).await?;

    if caps.1.to_uppercase().contains("STARTTLS") {
        if let Ok((220, _)) = send_cmd(&mut reader, "STARTTLS").await {
            let tcp = reader.into_inner();
            if let Ok(connector) = build_opportunistic_tls_connector() {
                if let Ok(name) = ServerName::try_from(host.to_string()) {
                    if let Ok(tls) = connector.connect(name, tcp).await {
                        let mut tls_reader = BufReader::new(tls);
                        send_cmd(&mut tls_reader, &format!("EHLO {helo_host}")).await?;
                        return finish_smtp_tx(&mut tls_reader, sender, recipient, raw_mime).await;
                    }
                }
            }
            return Err((454, "STARTTLS handshake gagal".into()));
        }
    }

    finish_smtp_tx(&mut reader, sender, recipient, raw_mime).await
}

async fn finish_smtp_tx<S: AsyncRead + AsyncWrite + Unpin>(
    reader: &mut BufReader<S>,
    sender: &str,
    recipient: &str,
    raw_mime: &str,
) -> Result<(u16, String), (u16, String)> {
    send_cmd(reader, &format!("MAIL FROM:<{sender}>")).await?;
    send_cmd(reader, &format!("RCPT TO:<{recipient}>")).await?;
    let (code, msg) = send_cmd(reader, "DATA").await?;
    if code != 354 {
        return Err((code, msg));
    }

    let mut payload = String::with_capacity(raw_mime.len() + 16);
    for line in raw_mime.lines() {
        if line.starts_with('.') {
            payload.push('.');
        }
        payload.push_str(line);
        payload.push_str("\r\n");
    }
    payload.push_str(".\r\n");

    reader
        .get_mut()
        .write_all(payload.as_bytes())
        .await
        .map_err(|e| (421, e.to_string()))?;
    let result = read_smtp_reply(reader).await?;
    let _ = reader.get_mut().write_all(b"QUIT\r\n").await;
    Ok(result)
}

async fn send_cmd<S: AsyncRead + AsyncWrite + Unpin>(
    reader: &mut BufReader<S>,
    cmd: &str,
) -> Result<(u16, String), (u16, String)> {
    reader
        .get_mut()
        .write_all(format!("{cmd}\r\n").as_bytes())
        .await
        .map_err(|e| (421, e.to_string()))?;
    let (code, text) = read_smtp_reply(reader).await?;
    if code >= 400 {
        return Err((code, text));
    }
    Ok((code, text))
}

async fn read_smtp_reply<S: AsyncRead + AsyncWrite + Unpin>(
    reader: &mut BufReader<S>,
) -> Result<(u16, String), (u16, String)> {
    let mut full = String::new();
    let mut last_code = 0u16;
    loop {
        let mut line = String::new();
        let n = tokio::time::timeout(Duration::from_secs(15), reader.read_line(&mut line))
            .await
            .map_err(|_| (421, "SMTP read timeout".into()))?
            .map_err(|e| (421, e.to_string()))?;
        if n == 0 {
            return Err((421, "Koneksi SMTP ditutup oleh remote".into()));
        }
        let trimmed = line.trim_end_matches(['\r', '\n']);
        if trimmed.len() >= 3 {
            last_code = trimmed[..3].parse().unwrap_or(500);
        }
        full.push_str(trimmed);
        full.push('\n');
        if trimmed.as_bytes().get(3) != Some(&b'-') {
            break;
        }
    }
    Ok((last_code, full.trim().to_string()))
}
