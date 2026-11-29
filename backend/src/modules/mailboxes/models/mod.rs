use crate::db::orm::Entity;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct MailboxEntity {
    pub id: Uuid,
    pub user_id: Uuid,
    pub domain_id: Uuid,
    pub email_address: String,
    pub display_name: String,
    pub is_active: bool,
}

impl Entity for MailboxEntity {
    const TABLE: &'static str = "mailboxes";
}

#[derive(Debug, Clone, FromRow)]
pub struct MailboxQuotaEntity {
    pub storage_limit_bytes: i64,
    pub storage_used_bytes: i64,
}

impl Entity for MailboxQuotaEntity {
    const TABLE: &'static str = "mailbox_quotas";
    const PK: &'static str = "mailbox_id";
}

#[derive(Debug, Clone, FromRow)]
pub struct MailboxAppPasswordEntity {
    pub id: Uuid,
    pub label: String,
}

impl Entity for MailboxAppPasswordEntity {
    const TABLE: &'static str = "mailbox_app_passwords";
}
