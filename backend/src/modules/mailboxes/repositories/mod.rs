use crate::db::orm::{BaseRepository, PageQuery};
use crate::error::AppResult;
use crate::modules::mailboxes::models::{
    MailboxAppPasswordEntity, MailboxEntity, MailboxQuotaEntity,
};
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct MailboxRepository {
    mailboxes: BaseRepository<MailboxEntity>,
    quotas: BaseRepository<MailboxQuotaEntity>,
    app_passwords: BaseRepository<MailboxAppPasswordEntity>,
}

impl MailboxRepository {
    pub fn new(pool: PgPool) -> Self {
        Self {
            mailboxes: BaseRepository::new(pool.clone()),
            quotas: BaseRepository::new(pool.clone()),
            app_passwords: BaseRepository::new(pool),
        }
    }

    pub async fn find_by_id(&self, id: Uuid) -> AppResult<Option<MailboxEntity>> {
        self.mailboxes.find_by_id(id).await
    }

    pub async fn find_by_email(&self, email: &str) -> AppResult<Option<MailboxEntity>> {
        let mut qb = self
            .mailboxes
            .query_builder("SELECT * FROM mailboxes WHERE LOWER(email_address) = LOWER(");
        qb.push_bind(email).push(") LIMIT 1");
        let row = qb
            .build_query_as::<MailboxEntity>()
            .fetch_optional(self.mailboxes.pool())
            .await?;
        Ok(row)
    }

    pub async fn list_for_user(
        &self,
        user_id: Uuid,
        page: PageQuery,
    ) -> AppResult<(Vec<MailboxEntity>, i64)> {
        let total: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM mailboxes WHERE user_id = $1")
            .bind(user_id)
            .fetch_one(self.mailboxes.pool())
            .await?;

        let mut qb = self
            .mailboxes
            .query_builder("SELECT * FROM mailboxes WHERE user_id = ");
        qb.push_bind(user_id)
            .push(" ORDER BY created_at DESC LIMIT ")
            .push_bind(page.limit())
            .push(" OFFSET ")
            .push_bind(page.offset());

        let items = qb
            .build_query_as::<MailboxEntity>()
            .fetch_all(self.mailboxes.pool())
            .await?;
        Ok((items, total))
    }

    pub async fn create_mailbox(
        &self,
        user_id: Uuid,
        domain_id: Uuid,
        local_part: &str,
        email_address: &str,
        display_name: &str,
    ) -> AppResult<MailboxEntity> {
        let mut qb = self.mailboxes.query_builder(
            "INSERT INTO mailboxes (user_id, domain_id, local_part, email_address, display_name) VALUES (",
        );
        qb.push_bind(user_id)
            .push(", ")
            .push_bind(domain_id)
            .push(", ")
            .push_bind(local_part)
            .push(", ")
            .push_bind(email_address)
            .push(", ")
            .push_bind(display_name)
            .push(") RETURNING *");

        let row = qb
            .build_query_as::<MailboxEntity>()
            .fetch_one(self.mailboxes.pool())
            .await?;
        Ok(row)
    }

    pub async fn init_quota_and_folders(
        &self,
        mailbox_id: Uuid,
        storage_limit_bytes: i64,
    ) -> AppResult<MailboxQuotaEntity> {
        let mut qb = self.quotas.query_builder(
            "INSERT INTO mailbox_quotas (mailbox_id, storage_limit_bytes) VALUES (",
        );
        qb.push_bind(mailbox_id)
            .push(", ")
            .push_bind(storage_limit_bytes)
            .push(") RETURNING *");
        let quota = qb
            .build_query_as::<MailboxQuotaEntity>()
            .fetch_one(self.quotas.pool())
            .await?;

        let folders = [
            ("Inbox", "inbox", "inbox"),
            ("Sent", "sent", "sent"),
            ("Drafts", "drafts", "drafts"),
            ("Spam", "spam", "spam"),
            ("Trash", "trash", "trash"),
        ];
        for (name, slug, role) in folders {
            sqlx::query(
                "INSERT INTO folders (mailbox_id, name, slug, system_role) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING",
            )
            .bind(mailbox_id)
            .bind(name)
            .bind(slug)
            .bind(role)
            .execute(self.mailboxes.pool())
            .await?;
        }

        Ok(quota)
    }

    pub async fn get_quota(&self, mailbox_id: Uuid) -> AppResult<Option<MailboxQuotaEntity>> {
        self.quotas.find_by_id(mailbox_id).await
    }

    pub async fn create_app_password(
        &self,
        mailbox_id: Uuid,
        label: &str,
        password_hash: &str,
    ) -> AppResult<MailboxAppPasswordEntity> {
        let mut qb = self.app_passwords.query_builder(
            "INSERT INTO mailbox_app_passwords (mailbox_id, label, password_hash) VALUES (",
        );
        qb.push_bind(mailbox_id)
            .push(", ")
            .push_bind(label)
            .push(", ")
            .push_bind(password_hash)
            .push(") RETURNING *");
        let row = qb
            .build_query_as::<MailboxAppPasswordEntity>()
            .fetch_one(self.app_passwords.pool())
            .await?;
        Ok(row)
    }

    #[allow(dead_code)]
    pub async fn list_app_passwords(
        &self,
        mailbox_id: Uuid,
    ) -> AppResult<Vec<MailboxAppPasswordEntity>> {
        let mut qb = self
            .app_passwords
            .query_builder("SELECT * FROM mailbox_app_passwords WHERE mailbox_id = ");
        qb.push_bind(mailbox_id);
        let rows = qb
            .build_query_as::<MailboxAppPasswordEntity>()
            .fetch_all(self.app_passwords.pool())
            .await?;
        Ok(rows)
    }
}
