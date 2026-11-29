use crate::db::orm::PageQuery;
use crate::error::AppResult;
use crate::modules::messages::models::{FolderEntity, ThreadEntity};
use crate::modules::messages::repositories::{apply_thread_filters, MessageRepository};
use uuid::Uuid;

impl MessageRepository {
    pub async fn list_folders(&self, mailbox_id: Uuid) -> AppResult<Vec<FolderEntity>> {
        let rows = sqlx::query_as::<_, FolderEntity>(
            "SELECT id, name, slug, system_role, color FROM folders WHERE mailbox_id = $1 ORDER BY system_role NULLS LAST, name ASC",
        )
        .bind(mailbox_id)
        .fetch_all(self.messages.pool())
        .await?;
        Ok(rows)
    }

    pub async fn create_folder(
        &self,
        mailbox_id: Uuid,
        name: &str,
        slug: &str,
        color: Option<&str>,
    ) -> AppResult<FolderEntity> {
        let row = sqlx::query_as::<_, FolderEntity>(
            "INSERT INTO folders (mailbox_id, name, slug, color) VALUES ($1, $2, $3, $4) RETURNING id, name, slug, system_role, color",
        )
        .bind(mailbox_id)
        .bind(name)
        .bind(slug)
        .bind(color)
        .fetch_one(self.messages.pool())
        .await?;
        Ok(row)
    }

    pub async fn delete_folder(&self, mailbox_id: Uuid, folder_id: Uuid) -> AppResult<bool> {
        let res = sqlx::query(
            "DELETE FROM folders WHERE id = $1 AND mailbox_id = $2 AND system_role IS NULL",
        )
        .bind(folder_id)
        .bind(mailbox_id)
        .execute(self.messages.pool())
        .await?;
        Ok(res.rows_affected() > 0)
    }

    pub async fn ensure_archive_folder(&self, mailbox_id: Uuid) -> AppResult<Uuid> {
        if let Some(id) = self.find_folder_id(mailbox_id, "archive").await? {
            return Ok(id);
        }
        let id: Uuid = sqlx::query_scalar(
            "INSERT INTO folders (mailbox_id, name, slug, system_role) VALUES ($1, 'Archive', 'archive', 'archive') ON CONFLICT (mailbox_id, slug) DO UPDATE SET name = EXCLUDED.name RETURNING id",
        )
        .bind(mailbox_id)
        .fetch_one(self.messages.pool())
        .await?;
        Ok(id)
    }

    pub async fn list_threads_all(
        &self,
        mailbox_id: Uuid,
        search: Option<&str>,
        filter_mode: Option<&str>,
        page: PageQuery,
    ) -> AppResult<(Vec<ThreadEntity>, i64)> {
        let mut count_qb = self.threads.query_builder(
            "SELECT COUNT(DISTINCT t.id) FROM threads t INNER JOIN messages m ON m.thread_id = t.id INNER JOIN folders f ON f.id = m.folder_id WHERE t.mailbox_id = ",
        );
        count_qb
            .push_bind(mailbox_id)
            .push(" AND f.slug NOT IN ('spam', 'trash')");
        apply_thread_filters(&mut count_qb, search, filter_mode);
        let total: i64 = count_qb
            .build_query_scalar()
            .fetch_one(self.threads.pool())
            .await?;

        let mut qb = self.threads.query_builder(
            "SELECT DISTINCT t.* FROM threads t INNER JOIN messages m ON m.thread_id = t.id INNER JOIN folders f ON f.id = m.folder_id WHERE t.mailbox_id = ",
        );
        qb.push_bind(mailbox_id)
            .push(" AND f.slug NOT IN ('spam', 'trash')");
        apply_thread_filters(&mut qb, search, filter_mode);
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

    pub async fn mark_thread_unread(&self, thread_id: Uuid) -> AppResult<()> {
        sqlx::query("UPDATE threads SET unread_count = 1 WHERE id = $1 AND unread_count = 0")
            .bind(thread_id)
            .execute(self.threads.pool())
            .await?;
        sqlx::query(
            "DELETE FROM message_flags WHERE flag_name = '\\Seen' AND message_id IN (SELECT id FROM messages WHERE thread_id = $1)",
        )
        .bind(thread_id)
        .execute(self.messages.pool())
        .await?;
        Ok(())
    }
}
