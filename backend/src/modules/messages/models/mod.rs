use crate::db::orm::Entity;
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct ThreadEntity {
    pub id: Uuid,
    pub mailbox_id: Uuid,
    pub subject_normalized: String,
    pub snippet: String,
    pub message_count: i32,
    pub unread_count: i32,
    pub is_starred: bool,
    pub last_message_at: DateTime<Utc>,
}

impl Entity for ThreadEntity {
    const TABLE: &'static str = "threads";
}

#[derive(Debug, Clone, FromRow)]
pub struct MessageEntity {
    pub id: Uuid,
    pub thread_id: Uuid,
    pub rfc_message_id: String,
    pub subject: String,
    pub snippet: String,
    pub storage_object_uuid: Uuid,
    pub encryption_salt: Vec<u8>,
    pub encryption_nonce: Vec<u8>,
    pub received_at: DateTime<Utc>,
}

impl Entity for MessageEntity {
    const TABLE: &'static str = "messages";
}

#[derive(Debug, Clone, FromRow)]
pub struct MessageRecipientEntity {
    pub recipient_type: String,
    pub display_name: Option<String>,
    pub email_address: String,
}

impl Entity for MessageRecipientEntity {
    const TABLE: &'static str = "message_recipients";
}

#[derive(Debug, Clone, FromRow)]
pub struct FolderEntity {
    pub id: Uuid,
    pub name: String,
    pub slug: String,
    pub system_role: Option<String>,
    pub color: Option<String>,
}

impl Entity for FolderEntity {
    const TABLE: &'static str = "folders";
}
