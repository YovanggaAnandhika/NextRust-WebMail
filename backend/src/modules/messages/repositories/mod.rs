use crate::db::orm::{BaseRepository, PageQuery};
use crate::error::AppResult;
use crate::modules::messages::models::{
    MessageEntity, MessageRecipientEntity, ThreadEntity,
};
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct MessageRepository {
    threads: BaseRepository<ThreadEntity>,
    messages: BaseRepository<MessageEntity>,
    recipients: BaseRepository<MessageRecipientEntity>,
}

impl MessageRepository {
    pub fn new(pool: PgPool) -> Self {
        Self {
            threads: BaseRepository::new(pool.clone()),
            messages: BaseRepository::new(pool.clone()),
            recipients: BaseRepository::new(pool),
        }
    }

    pub async fn find_folder_id(&self, mailbox_id: Uuid, slug: &str) -> AppResult<Option<Uuid>> {
        let id = sqlx::query_scalar(
            "SELECT id FROM folders WHERE mailbox_id = $1 AND slug = $2 LIMIT 1",
        )
        .bind(mailbox_id)
        .bind(slug)
        .fetch_optional(self.messages.pool())
        .await?;
        Ok(id)
    }

    pub async fn list_threads(
        &self,
        mailbox_id: Uuid,
        folder_id: Uuid,
        search: Option<&str>,
        page: PageQuery,
    ) -> AppResult<(Vec<ThreadEntity>, i64)> {
        let mut count_qb = self.threads.query_builder(
            "SELECT COUNT(DISTINCT t.id) FROM threads t INNER JOIN messages m ON m.thread_id = t.id WHERE t.mailbox_id = ",
        );
        count_qb.push_bind(mailbox_id).push(" AND m.folder_id = ").push_bind(folder_id);
        if let Some(q) = search {
            count_qb
                .push(" AND (t.subject_normalized ILIKE ")
                .push_bind(format!("%{q}%"))
                .push(" OR m.snippet ILIKE ")
                .push_bind(format!("%{q}%"))
                .push(")");
        }
        let total: i64 = count_qb
            .build_query_scalar()
            .fetch_one(self.threads.pool())
            .await?;

        let mut qb = self.threads.query_builder(
            "SELECT DISTINCT t.* FROM threads t INNER JOIN messages m ON m.thread_id = t.id WHERE t.mailbox_id = ",
        );
        qb.push_bind(mailbox_id).push(" AND m.folder_id = ").push_bind(folder_id);
        if let Some(q) = search {
            qb.push(" AND (t.subject_normalized ILIKE ")
                .push_bind(format!("%{q}%"))
                .push(" OR m.snippet ILIKE ")
                .push_bind(format!("%{q}%"))
                .push(")");
        }
        qb.push(" ORDER BY t.last_message_at DESC LIMIT ")
            .push_bind(page.limit())
            .push(" OFFSET ")
            .push_bind(page.offset());

        let items = qb
            .build_query_as::<ThreadEntity>()
            .fetch_all(self.threads.pool())
            .await?;
        Ok((items, total))
    }

    pub async fn find_thread(&self, thread_id: Uuid) -> AppResult<Option<ThreadEntity>> {
        self.threads.find_by_id(thread_id).await
    }

    pub async fn list_thread_messages(&self, thread_id: Uuid) -> AppResult<Vec<MessageEntity>> {
        let mut qb = self
            .messages
            .query_builder("SELECT * FROM messages WHERE thread_id = ");
        qb.push_bind(thread_id).push(" ORDER BY received_at ASC");
        let rows = qb
            .build_query_as::<MessageEntity>()
            .fetch_all(self.messages.pool())
            .await?;
        Ok(rows)
    }

    pub async fn list_recipients(&self, message_id: Uuid) -> AppResult<Vec<MessageRecipientEntity>> {
        let mut qb = self
            .recipients
            .query_builder("SELECT * FROM message_recipients WHERE message_id = ");
        qb.push_bind(message_id);
        let rows = qb
            .build_query_as::<MessageRecipientEntity>()
            .fetch_all(self.recipients.pool())
            .await?;
        Ok(rows)
    }

    pub async fn list_flags(&self, message_id: Uuid) -> AppResult<Vec<String>> {
        let flags = sqlx::query_scalar(
            "SELECT flag_name FROM message_flags WHERE message_id = $1 ORDER BY flag_name ASC",
        )
        .bind(message_id)
        .fetch_all(self.messages.pool())
        .await?;
        Ok(flags)
    }

    pub async fn create_thread(
        &self,
        mailbox_id: Uuid,
        subject_normalized: &str,
        snippet: &str,
        unread_count: i32,
    ) -> AppResult<ThreadEntity> {
        let mut qb = self.threads.query_builder(
            "INSERT INTO threads (mailbox_id, subject_normalized, snippet, unread_count) VALUES (",
        );
        qb.push_bind(mailbox_id)
            .push(", ")
            .push_bind(subject_normalized)
            .push(", ")
            .push_bind(snippet)
            .push(", ")
            .push_bind(unread_count)
            .push(") RETURNING *");
        let row = qb
            .build_query_as::<ThreadEntity>()
            .fetch_one(self.threads.pool())
            .await?;
        Ok(row)
    }

    #[allow(clippy::too_many_arguments)]
    pub async fn create_message(
        &self,
        mailbox_id: Uuid,
        thread_id: Uuid,
        folder_id: Uuid,
        rfc_message_id: &str,
        in_reply_to: Option<&str>,
        subject: &str,
        snippet: &str,
        size_bytes: i64,
        storage_object_uuid: Uuid,
        salt: &[u8],
        nonce: &[u8],
    ) -> AppResult<MessageEntity> {
        let next_uid: i64 = sqlx::query_scalar(
            "UPDATE folders SET uid_next = uid_next + 1 WHERE id = $1 RETURNING uid_next - 1",
        )
        .bind(folder_id)
        .fetch_one(self.messages.pool())
        .await?;

        let mut qb = self.messages.query_builder(
            "INSERT INTO messages (mailbox_id, thread_id, folder_id, imap_uid, rfc_message_id, in_reply_to, subject, snippet, size_bytes, storage_object_uuid, encryption_salt, encryption_nonce) VALUES (",
        );
        qb.push_bind(mailbox_id)
            .push(", ")
            .push_bind(thread_id)
            .push(", ")
            .push_bind(folder_id)
            .push(", ")
            .push_bind(next_uid)
            .push(", ")
            .push_bind(rfc_message_id)
            .push(", ")
            .push_bind(in_reply_to)
            .push(", ")
            .push_bind(subject)
            .push(", ")
            .push_bind(snippet)
            .push(", ")
            .push_bind(size_bytes)
            .push(", ")
            .push_bind(storage_object_uuid)
            .push(", ")
            .push_bind(salt)
            .push(", ")
            .push_bind(nonce)
            .push(") RETURNING *");

        let row = qb
            .build_query_as::<MessageEntity>()
            .fetch_one(self.messages.pool())
            .await?;
        Ok(row)
    }

    pub async fn add_recipient(
        &self,
        message_id: Uuid,
        recipient_type: &str,
        display_name: Option<&str>,
        email_address: &str,
    ) -> AppResult<()> {
        sqlx::query(
            "INSERT INTO message_recipients (message_id, recipient_type, display_name, email_address) VALUES ($1, $2, $3, $4)",
        )
        .bind(message_id)
        .bind(recipient_type)
        .bind(display_name)
        .bind(email_address)
        .execute(self.recipients.pool())
        .await?;
        Ok(())
    }

    pub async fn enqueue_outbound(
        &self,
        message_id: Uuid,
        sender: &str,
        recipient: &str,
    ) -> AppResult<()> {
        sqlx::query(
            "INSERT INTO outbound_queue (message_id, sender_address, recipient_address) VALUES ($1, $2, $3)",
        )
        .bind(message_id)
        .bind(sender)
        .bind(recipient)
        .execute(self.messages.pool())
        .await?;
        Ok(())
    }

    pub async fn mark_thread_read(&self, thread_id: Uuid) -> AppResult<()> {
        sqlx::query("UPDATE threads SET unread_count = 0 WHERE id = $1")
            .bind(thread_id)
            .execute(self.threads.pool())
            .await?;
        sqlx::query(
            "INSERT INTO message_flags (message_id, flag_name) SELECT id, '\\Seen' FROM messages WHERE thread_id = $1 ON CONFLICT DO NOTHING",
        )
        .bind(thread_id)
        .execute(self.messages.pool())
        .await?;
        Ok(())
    }

    pub async fn toggle_thread_star(&self, thread_id: Uuid) -> AppResult<()> {
        sqlx::query("UPDATE threads SET is_starred = NOT is_starred WHERE id = $1")
            .bind(thread_id)
            .execute(self.threads.pool())
            .await?;
        Ok(())
    }

    pub async fn move_thread_folder(&self, thread_id: Uuid, folder_id: Uuid) -> AppResult<()> {
        sqlx::query("UPDATE messages SET folder_id = $1 WHERE thread_id = $2")
            .bind(folder_id)
            .bind(thread_id)
            .execute(self.messages.pool())
            .await?;
        Ok(())
    }
}
