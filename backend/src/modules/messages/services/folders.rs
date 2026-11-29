use crate::error::{AppError, AppResult};
use crate::modules::messages::models::FolderEntity;
use crate::modules::messages::services::MessageService;
use uuid::Uuid;

impl MessageService {
    pub async fn list_folders(&self, mailbox_id: Uuid) -> AppResult<Vec<FolderEntity>> {
        self.repo.list_folders(mailbox_id).await
    }

    pub async fn create_folder(
        &self,
        mailbox_id: Uuid,
        name: &str,
        color: Option<&str>,
    ) -> AppResult<FolderEntity> {
        let clean = name.trim();
        if clean.is_empty() {
            return Err(AppError::InvalidInput("Nama label wajib diisi".into()));
        }
        let slug: String = clean
            .to_lowercase()
            .chars()
            .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
            .collect::<String>()
            .trim_matches('-')
            .to_string();
        if slug.is_empty() {
            return Err(AppError::InvalidInput("Nama label tidak valid".into()));
        }
        self.repo.create_folder(mailbox_id, clean, &slug, color).await
    }

    pub async fn delete_folder(&self, mailbox_id: Uuid, folder_id: Uuid) -> AppResult<bool> {
        self.repo.delete_folder(mailbox_id, folder_id).await
    }
}
