use crate::error::AppResult;
use crate::modules::messages::models::{MessageEntity, ThreadEntity};
use crate::modules::messages::repositories::MessageRepository;
use uuid::Uuid;

pub struct NewMessageRecord<'a> {
    pub mailbox_id: Uuid,
    pub thread_id: Uuid,
    pub folder_id: Uuid,
    pub rfc_message_id: &'a str,
    pub in_reply_to: Option<&'a str>,
    pub subject: &'a str,
    pub snippet: &'a str,
    pub size_bytes: i64,
    pub storage_object_uuid: Uuid,
    pub salt: &'a [u8],
    pub nonce: &'a [u8],
}

impl MessageRepository {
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

    pub async fn create_message(&self, rec: NewMessageRecord<'_>) -> AppResult<MessageEntity> {
        let next_uid: i64 = sqlx::query_scalar(
            "UPDATE folders SET uid_next = uid_next + 1 WHERE id = $1 RETURNING uid_next - 1",
        )
        .bind(rec.folder_id)
        .fetch_one(self.messages.pool())
        .await?;

        let mut qb = self.messages.query_builder(
            "INSERT INTO messages (mailbox_id, thread_id, folder_id, imap_uid, rfc_message_id, in_reply_to, subject, snippet, size_bytes, storage_object_uuid, encryption_salt, encryption_nonce) VALUES (",
        );
        qb.push_bind(rec.mailbox_id)
            .push(", ")
            .push_bind(rec.thread_id)
            .push(", ")
            .push_bind(rec.folder_id)
            .push(", ")
            .push_bind(next_uid)
            .push(", ")
            .push_bind(rec.rfc_message_id)
            .push(", ")
            .push_bind(rec.in_reply_to)
            .push(", ")
            .push_bind(rec.subject)
            .push(", ")
            .push_bind(rec.snippet)
            .push(", ")
            .push_bind(rec.size_bytes)
            .push(", ")
            .push_bind(rec.storage_object_uuid)
            .push(", ")
            .push_bind(rec.salt)
            .push(", ")
            .push_bind(rec.nonce)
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
