use crate::db::orm::Entity;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct AttachmentEntity {
    pub filename: String,
    pub content_type: String,
    pub storage_object_uuid: Uuid,
    pub encryption_salt: Vec<u8>,
    pub encryption_nonce: Vec<u8>,
}

impl Entity for AttachmentEntity {
    const TABLE: &'static str = "attachments";
}

#[derive(Debug, Clone, FromRow)]
pub struct AttachmentUploadSessionEntity {
    pub id: Uuid,
    pub total_chunks: i32,
}

impl Entity for AttachmentUploadSessionEntity {
    const TABLE: &'static str = "attachment_upload_sessions";
}
