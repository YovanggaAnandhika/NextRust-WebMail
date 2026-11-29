pub mod mutations;

use crate::db::orm::{BaseRepository, PageQuery};
use crate::error::AppResult;
use crate::modules::messages::models::{
    MessageEntity, MessageRecipientEntity, ThreadEntity,
};
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct MessageRepository {
    pub(super) threads: BaseRepository<ThreadEntity>,
    pub(super) messages: BaseRepository<MessageEntity>,
    pub(super) recipients: BaseRepository<MessageRecipientEntity>,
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
}
