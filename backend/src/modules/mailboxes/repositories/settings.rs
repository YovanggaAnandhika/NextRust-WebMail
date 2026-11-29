use crate::error::AppResult;
use crate::modules::mailboxes::models::{AppPasswordSummary, MailboxSignatureEntity};
use crate::modules::mailboxes::repositories::MailboxRepository;
use uuid::Uuid;

impl MailboxRepository {
    pub async fn list_app_passwords(&self, mailbox_id: Uuid) -> AppResult<Vec<AppPasswordSummary>> {
        let rows = sqlx::query_as::<_, AppPasswordSummary>(
            "SELECT id, label, created_at FROM mailbox_app_passwords WHERE mailbox_id = $1 ORDER BY created_at DESC",
        )
        .bind(mailbox_id)
        .fetch_all(self.mailboxes.pool())
        .await?;
        Ok(rows)
    }

    pub async fn delete_app_password(&self, mailbox_id: Uuid, id: Uuid) -> AppResult<bool> {
        let res = sqlx::query("DELETE FROM mailbox_app_passwords WHERE id = $1 AND mailbox_id = $2")
            .bind(id)
            .bind(mailbox_id)
            .execute(self.mailboxes.pool())
            .await?;
        Ok(res.rows_affected() > 0)
    }

    pub async fn list_signatures(&self, mailbox_id: Uuid) -> AppResult<Vec<MailboxSignatureEntity>> {
        let rows = sqlx::query_as::<_, MailboxSignatureEntity>(
            "SELECT id, mailbox_id, name, html_body, text_body, is_default FROM mailbox_signatures WHERE mailbox_id = $1 ORDER BY is_default DESC, name ASC",
        )
        .bind(mailbox_id)
        .fetch_all(self.mailboxes.pool())
        .await?;
        Ok(rows)
    }

    pub async fn save_signature(
        &self,
        id: Option<Uuid>,
        mailbox_id: Uuid,
        name: &str,
        html_body: &str,
        text_body: &str,
        is_default: bool,
    ) -> AppResult<MailboxSignatureEntity> {
        if is_default {
            sqlx::query("UPDATE mailbox_signatures SET is_default = FALSE WHERE mailbox_id = $1")
                .bind(mailbox_id)
                .execute(self.mailboxes.pool())
                .await?;
        }
        let row = match id {
            Some(sig_id) => {
                sqlx::query_as::<_, MailboxSignatureEntity>(
                    "UPDATE mailbox_signatures SET name = $1, html_body = $2, text_body = $3, is_default = $4, updated_at = NOW() WHERE id = $5 AND mailbox_id = $6 RETURNING id, mailbox_id, name, html_body, text_body, is_default",
                )
                .bind(name)
                .bind(html_body)
                .bind(text_body)
                .bind(is_default)
                .bind(sig_id)
                .bind(mailbox_id)
                .fetch_one(self.mailboxes.pool())
                .await?
            }
            None => {
                sqlx::query_as::<_, MailboxSignatureEntity>(
                    "INSERT INTO mailbox_signatures (mailbox_id, name, html_body, text_body, is_default) VALUES ($1, $2, $3, $4, $5) RETURNING id, mailbox_id, name, html_body, text_body, is_default",
                )
                .bind(mailbox_id)
                .bind(name)
                .bind(html_body)
                .bind(text_body)
                .bind(is_default)
                .fetch_one(self.mailboxes.pool())
                .await?
            }
        };
        Ok(row)
    }

    pub async fn delete_signature(&self, mailbox_id: Uuid, id: Uuid) -> AppResult<bool> {
        let res = sqlx::query("DELETE FROM mailbox_signatures WHERE id = $1 AND mailbox_id = $2")
            .bind(id)
            .bind(mailbox_id)
            .execute(self.mailboxes.pool())
            .await?;
        Ok(res.rows_affected() > 0)
    }
}
