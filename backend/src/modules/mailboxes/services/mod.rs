pub mod filters;
pub mod settings;

use crate::db::orm::PageQuery;
use crate::error::{AppError, AppResult};
use crate::modules::auth::services::hash_password;
use crate::modules::domains::repositories::DomainRepository;
use crate::modules::mailboxes::models::{MailboxEntity, MailboxQuotaEntity};
use crate::modules::mailboxes::repositories::MailboxRepository;
use rand::rngs::OsRng;
use rand::RngCore;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct MailboxWithQuota {
    pub mailbox: MailboxEntity,
    pub quota: Option<MailboxQuotaEntity>,
}

#[derive(Debug, Clone)]
pub struct MailboxService {
    repo: MailboxRepository,
    domain_repo: DomainRepository,
}

impl MailboxService {
    pub fn new(repo: MailboxRepository, domain_repo: DomainRepository) -> Self {
        Self { repo, domain_repo }
    }

    pub async fn list_for_user(
        &self,
        user_id: Uuid,
        page: PageQuery,
    ) -> AppResult<(Vec<MailboxWithQuota>, i64)> {
        let (items, total) = self.repo.list_for_user(user_id, page).await?;
        let mut out = Vec::with_capacity(items.len());
        for mailbox in items {
            let quota = self.repo.get_quota(mailbox.id).await?;
            out.push(MailboxWithQuota { mailbox, quota });
        }
        Ok((out, total))
    }

    pub async fn create_mailbox(
        &self,
        user_id: Uuid,
        domain_id: Uuid,
        local_part: &str,
        display_name: &str,
        storage_limit_bytes: i64,
    ) -> AppResult<MailboxWithQuota> {
        let clean_local = local_part.trim().to_lowercase();
        if clean_local.is_empty() || clean_local.contains('@') {
            return Err(AppError::InvalidInput("local_part email tidak valid".into()));
        }

        let domain = self
            .domain_repo
            .find_by_id(domain_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Domain tidak ditemukan".into()))?;

        let email = format!("{clean_local}@{}", domain.name);
        if self.repo.find_by_email(&email).await?.is_some() {
            return Err(AppError::Conflict("Alamat mailbox sudah terdaftar".into()));
        }

        let mailbox = self
            .repo
            .create_mailbox(user_id, domain_id, &clean_local, &email, display_name.trim())
            .await?;

        let limit = if storage_limit_bytes <= 0 {
            5_368_709_120
        } else {
            storage_limit_bytes
        };
        let quota = self.repo.init_quota_and_folders(mailbox.id, limit).await?;
        Ok(MailboxWithQuota {
            mailbox,
            quota: Some(quota),
        })
    }

    pub async fn create_app_password(
        &self,
        user_id: Uuid,
        mailbox_id: Uuid,
        label: &str,
    ) -> AppResult<(Uuid, String, String)> {
        let mailbox = self
            .repo
            .find_by_id(mailbox_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Mailbox tidak ditemukan".into()))?;

        if mailbox.user_id != user_id {
            return Err(AppError::Forbidden("Bukan pemilik mailbox".into()));
        }

        let mut bytes = [0u8; 12];
        OsRng.fill_bytes(&mut bytes);
        let plain_password = hex::encode(bytes);
        let hash = hash_password(&plain_password)?;

        let saved = self
            .repo
            .create_app_password(mailbox_id, label.trim(), &hash)
            .await?;
        Ok((saved.id, saved.label, plain_password))
    }
}
