use std::io;

use laravel::mail::{Email, SentMessage, Transport};
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpStream;

#[derive(Clone, Debug)]
pub struct SmtpConfig {
    pub host: String,
    pub port: u16,
    pub username: String,
    pub password: String,
}

pub struct SmtpTransport {
    pub config: SmtpConfig,
}

fn smtp_err(msg: impl Into<String>) -> laravel::Error {
    io::Error::other(msg.into()).into()
}

impl Transport for SmtpTransport {
    async fn send(&self, email: &Email) -> laravel::Result<SentMessage> {
        let addr = format!("{}:{}", self.config.host, self.config.port);
        let stream = TcpStream::connect(&addr)
            .await
            .map_err(|e| smtp_err(format!("SMTP connect to {addr} failed: {e}")))?;

        let (read_half, mut writer) = stream.into_split();
        let mut reader = BufReader::new(read_half);

        expect_code(&mut reader, 220).await?;

        send_cmd(&mut writer, &mut reader, "EHLO localhost", 250).await?;

        if !self.config.username.is_empty() {
            let credentials = format!("\0{}\0{}", self.config.username, self.config.password);
            let encoded = base64_encode(credentials.as_bytes());
            send_cmd(&mut writer, &mut reader, &format!("AUTH PLAIN {encoded}"), 235).await?;
        }

        let from_addr = email.from().email();
        send_cmd(&mut writer, &mut reader, &format!("MAIL FROM:<{from_addr}>"), 250).await?;

        for recipient in email.to() {
            send_cmd(
                &mut writer,
                &mut reader,
                &format!("RCPT TO:<{}>", recipient.email()),
                250,
            )
            .await?;
        }

        send_cmd(&mut writer, &mut reader, "DATA", 354).await?;

        let message_id = format!(
            "<{}.laravel-rust@localhost>",
            laravel::now().timestamp().as_nanosecond()
        );
        let mime = build_mime(email, &message_id);

        writer
            .write_all(mime.as_bytes())
            .await
            .map_err(|e| smtp_err(format!("SMTP DATA write failed: {e}")))?;
        writer
            .write_all(b"\r\n.\r\n")
            .await
            .map_err(|e| smtp_err(format!("SMTP DATA terminator failed: {e}")))?;
        writer
            .flush()
            .await
            .map_err(|e| smtp_err(format!("SMTP flush failed: {e}")))?;

        expect_code(&mut reader, 250).await?;

        let _ = send_cmd(&mut writer, &mut reader, "QUIT", 221).await;

        Ok(SentMessage::new(message_id))
    }
}

fn build_mime(email: &Email, message_id: &str) -> String {
    let to_header = email
        .to()
        .iter()
        .map(ToString::to_string)
        .collect::<Vec<_>>()
        .join(", ");

    let boundary = "----laravel-rust-boundary-01";
    let mut out = String::new();
    out.push_str(&format!("From: {}\r\n", email.from()));
    out.push_str(&format!("To: {to_header}\r\n"));
    out.push_str(&format!("Subject: {}\r\n", email.subject()));
    out.push_str(&format!("Message-ID: {message_id}\r\n"));
    out.push_str("MIME-Version: 1.0\r\n");

    match (email.text(), email.html()) {
        (Some(text), Some(html)) => {
            out.push_str(&format!(
                "Content-Type: multipart/alternative; boundary=\"{boundary}\"\r\n\r\n"
            ));
            out.push_str(&format!("--{boundary}\r\n"));
            out.push_str("Content-Type: text/plain; charset=utf-8\r\n\r\n");
            out.push_str(&dot_stuff(text));
            out.push_str(&format!("\r\n--{boundary}\r\n"));
            out.push_str("Content-Type: text/html; charset=utf-8\r\n\r\n");
            out.push_str(&dot_stuff(html));
            out.push_str(&format!("\r\n--{boundary}--"));
        }
        (None, Some(html)) => {
            out.push_str("Content-Type: text/html; charset=utf-8\r\n\r\n");
            out.push_str(&dot_stuff(html));
        }
        (Some(text), None) => {
            out.push_str("Content-Type: text/plain; charset=utf-8\r\n\r\n");
            out.push_str(&dot_stuff(text));
        }
        (None, None) => {
            out.push_str("Content-Type: text/plain; charset=utf-8\r\n\r\n");
        }
    }

    out
}

fn dot_stuff(body: &str) -> String {
    body.replace("\r\n", "\n")
        .split('\n')
        .map(|line| {
            if line.starts_with('.') {
                format!(".{line}")
            } else {
                line.to_string()
            }
        })
        .collect::<Vec<_>>()
        .join("\r\n")
}

async fn send_cmd(
    writer: &mut tokio::net::tcp::OwnedWriteHalf,
    reader: &mut BufReader<tokio::net::tcp::OwnedReadHalf>,
    cmd: &str,
    expected: u16,
) -> laravel::Result<()> {
    writer
        .write_all(format!("{cmd}\r\n").as_bytes())
        .await
        .map_err(|e| smtp_err(format!("SMTP write error: {e}")))?;
    writer
        .flush()
        .await
        .map_err(|e| smtp_err(format!("SMTP flush error: {e}")))?;
    expect_code(reader, expected).await
}

async fn expect_code(reader: &mut BufReader<tokio::net::tcp::OwnedReadHalf>, expected: u16) -> laravel::Result<()> {
    let mut last_line = String::new();

    loop {
        let mut line = String::new();
        let n = reader
            .read_line(&mut line)
            .await
            .map_err(|e| smtp_err(format!("SMTP read error: {e}")))?;

        if n == 0 {
            return Err(smtp_err("SMTP connection closed unexpectedly"));
        }

        last_line = line.trim().to_string();

        if last_line.len() >= 4 && last_line.as_bytes()[3] == b'-' {
            continue;
        }

        break;
    }

    let code: u16 = last_line.get(0..3).and_then(|s| s.parse().ok()).unwrap_or(0);

    if code != expected {
        return Err(smtp_err(format!(
            "SMTP unexpected response (expected {expected}): {last_line}"
        )));
    }

    Ok(())
}

fn base64_encode(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(input.len().div_ceil(3) * 4);

    for chunk in input.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = chunk.get(1).copied().unwrap_or(0) as u32;
        let b2 = chunk.get(2).copied().unwrap_or(0) as u32;
        let triple = (b0 << 16) | (b1 << 8) | b2;

        out.push(TABLE[((triple >> 18) & 0x3F) as usize] as char);
        out.push(TABLE[((triple >> 12) & 0x3F) as usize] as char);
        out.push(if chunk.len() > 1 {
            TABLE[((triple >> 6) & 0x3F) as usize] as char
        } else {
            '='
        });
        out.push(if chunk.len() > 2 {
            TABLE[(triple & 0x3F) as usize] as char
        } else {
            '='
        });
    }

    out
}
