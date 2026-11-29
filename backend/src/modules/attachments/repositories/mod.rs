use crate::db::orm::BaseRepository;
use crate::error::AppResult;
use crate::modules::attachments::models::{AttachmentEntity, AttachmentUploadSessionEntity};
use chrono::{Duration, Utc};
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct AttachmentRepository {
    attachments: BaseRepository<AttachmentEntity>,
    sessions: BaseRepository<AttachmentUploadSessionEntity>,
}

impl AttachmentRepository {
    pub fn new(pool: PgPool) -> Self {
        Self {
            attachments: BaseRepository::new(pool.clone()),
            sessions: BaseRepository::new(pool),
        }
    }

    pub async fn find_attachment(&self, id: Uuid) -> AppResult<Option<AttachmentEntity>> {
        self.attachments.find_by_id(id).await
    }

    pub async fn create_session(
        &self,
        mailbox_id: Uuid,
        filename: &str,
        content_type: &str,
        total_size_bytes: i64,
        total_chunks: i32,
        salt: &[u8],
    ) -> AppResult<AttachmentUploadSessionEntity> {
        let expires_at = Utc::now() + Duration::hours(6);
        let row = sqlx::query_as::<_, AttachmentUploadSessionEntity>(
            r#"
            INSERT INTO attachment_upload_sessions
            (mailbox_id, filename, content_type, total_size_bytes, total_chunks, encryption_salt, status, expires_at)
            VALUES ($1, $2, $3, $4, $5, $6, 'uploading', $7)
            RETURNING id, total_chunks
            "#,
        )
        .bind(mailbox_id)
        .bind(filename)
        .bind(content_type)
        .bind(total_size_bytes)
        .bind(total_chunks)
        .bind(salt)
        .bind(expires_at)
        .fetch_one(self.sessions.pool())
        .await?;
        Ok(row)
    }

    pub async fn find_session(
        &self,
        session_id: Uuid,
    ) -> AppResult<Option<AttachmentUploadSessionEntity>> {
        self.sessions.find_by_id(session_id).await
    }

    pub async fn record_chunk(
        &self,
        session_id: Uuid,
        chunk_index: i32,
        chunk_uuid: Uuid,
        nonce: &[u8],
        sha256: &str,
        size_bytes: i32,
    ) -> AppResult<i64> {
        sqlx::query(
            r#"
            INSERT INTO attachment_upload_chunks
            (session_id, chunk_index, chunk_uuid, chunk_nonce, sha256_checksum, size_bytes)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (session_id, chunk_index) DO NOTHING
            "#,
        )
        .bind(session_id)
        .bind(chunk_index)
        .bind(chunk_uuid)
        .bind(nonce)
        .bind(sha256)
        .bind(size_bytes)
        .execute(self.sessions.pool())
        .await?;

        let count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM attachment_upload_chunks WHERE session_id = $1",
        )
        .bind(session_id)
        .fetch_one(self.sessions.pool())
        .await?;
        Ok(count)
    }

    pub async fn mark_session_completed(&self, session_id: Uuid) -> AppResult<()> {
        sqlx::query("UPDATE attachment_upload_sessions SET status = 'completed' WHERE id = $1")
            .bind(session_id)
            .execute(self.sessions.pool())
            .await?;
        Ok(())
    }
}
