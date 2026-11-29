use crate::db::orm::Entity;
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[allow(dead_code)]
#[derive(Debug, Clone, FromRow)]
pub struct MailboxEntity {
    pub id: Uuid,
    pub user_id: Uuid,
    pub domain_id: Uuid,
    pub local_part: String,
    pub email_address: String,
    pub display_name: String,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl Entity for MailboxEntity {
    const TABLE: &'static str = "mailboxes";
}

#[allow(dead_code)]
#[derive(Debug, Clone, FromRow)]
pub struct MailboxQuotaEntity {
    pub mailbox_id: Uuid,
    pub storage_limit_bytes: i64,
    pub storage_used_bytes: i64,
    pub daily_send_limit: i32,
    pub daily_sent_count: i32,
}

impl Entity for MailboxQuotaEntity {
    const TABLE: &'static str = "mailbox_quotas";
    const PK: &'static str = "mailbox_id";
}

#[allow(dead_code)]
#[derive(Debug, Clone, FromRow)]
pub struct MailboxAppPasswordEntity {
    pub id: Uuid,
    pub mailbox_id: Uuid,
    pub label: String,
    pub password_hash: String,
    pub last_used_at: Option<DateTime<Utc>>,
    pub expires_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

impl Entity for MailboxAppPasswordEntity {
    const TABLE: &'static str = "mailbox_app_passwords";
}
