use std::env;

#[allow(dead_code)]
#[derive(Debug, Clone)]
pub struct AppConfig {
    pub database_url: String,
    pub grpc_addr: String,
    pub smtp_inbound_addr: String,
    pub smtp_submission_addr: String,
    pub smtps_addr: String,
    pub imap_addr: String,
    pub imaps_addr: String,
    pub jwt_secret: String,
    pub master_encryption_key: String,
    pub storage_root: String,
    pub clamav_addr: String,
    pub mail_hostname: String,
}

impl AppConfig {
    pub fn from_env() -> Self {
        let _ = dotenvy::dotenv();
        Self {
            database_url: env_or(
                "DATABASE_URL",
                "postgres://dkamail:dkamail_secret@localhost:5432/dkamail",
            ),
            grpc_addr: env_or("GRPC_ADDR", "0.0.0.0:50051"),
            smtp_inbound_addr: env_or("SMTP_INBOUND_ADDR", "0.0.0.0:25"),
            smtp_submission_addr: env_or("SMTP_SUBMISSION_ADDR", "0.0.0.0:587"),
            smtps_addr: env_or("SMTPS_ADDR", "0.0.0.0:465"),
            imap_addr: env_or("IMAP_ADDR", "0.0.0.0:143"),
            imaps_addr: env_or("IMAPS_ADDR", "0.0.0.0:993"),
            jwt_secret: env_or("JWT_SECRET", "dev-dkamail-jwt-secret-change-in-prod"),
            master_encryption_key: env_or(
                "MASTER_ENCRYPTION_KEY",
                "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
            ),
            storage_root: env_or("STORAGE_ROOT", "./storage"),
            clamav_addr: env_or("CLAMAV_ADDR", "127.0.0.1:3310"),
            mail_hostname: env_or("MAIL_HOSTNAME", "mail.dkamail.local"),
        }
    }
}

fn env_or(key: &str, default: &str) -> String {
    env::var(key).unwrap_or_else(|_| default.to_string())
}
