use crate::error::{AppError, AppResult};
use crate::modules::mailboxes::models::{AppPasswordSummary, MailboxSignatureEntity};
use crate::modules::mailboxes::services::MailboxService;
use uuid::Uuid;

pub struct SaveSignatureInput<'a> {
    pub user_id: Uuid,
    pub mailbox_id: Uuid,
    pub id: Option<Uuid>,
    pub name: &'a str,
    pub html_body: &'a str,
    pub text_body: &'a str,
    pub is_default: bool,
}

impl MailboxService {
    pub(super) async fn assert_owner(&self, user_id: Uuid, mailbox_id: Uuid) -> AppResult<()> {
        let mailbox = self
            .repo
            .find_by_id(mailbox_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Mailbox tidak ditemukan".into()))?;
        if mailbox.user_id != user_id {
            return Err(AppError::Forbidden("Bukan pemilik mailbox".into()));
        }
        Ok(())
    }

    pub async fn list_app_passwords(
        &self,
        user_id: Uuid,
        mailbox_id: Uuid,
    ) -> AppResult<Vec<AppPasswordSummary>> {
        self.assert_owner(user_id, mailbox_id).await?;
        self.repo.list_app_passwords(mailbox_id).await
    }

    pub async fn delete_app_password(
        &self,
        user_id: Uuid,
        mailbox_id: Uuid,
        id: Uuid,
    ) -> AppResult<bool> {
        self.assert_owner(user_id, mailbox_id).await?;
        self.repo.delete_app_password(mailbox_id, id).await
    }

    pub async fn list_signatures(
        &self,
        user_id: Uuid,
        mailbox_id: Uuid,
    ) -> AppResult<Vec<MailboxSignatureEntity>> {
        self.assert_owner(user_id, mailbox_id).await?;
        self.repo.list_signatures(mailbox_id).await
    }

    pub async fn save_signature(
        &self,
        input: SaveSignatureInput<'_>,
    ) -> AppResult<MailboxSignatureEntity> {
        self.assert_owner(input.user_id, input.mailbox_id).await?;
        if input.name.trim().is_empty() {
            return Err(AppError::InvalidInput("Nama tanda tangan wajib diisi".into()));
        }
        self.repo
            .save_signature(
                input.id,
                input.mailbox_id,
                input.name.trim(),
                input.html_body,
                input.text_body,
                input.is_default,
            )
            .await
    }

    pub async fn delete_signature(
        &self,
        user_id: Uuid,
        mailbox_id: Uuid,
        id: Uuid,
    ) -> AppResult<bool> {
        self.assert_owner(user_id, mailbox_id).await?;
        self.repo.delete_signature(mailbox_id, id).await
    }
}
