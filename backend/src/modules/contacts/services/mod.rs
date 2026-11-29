use crate::db::orm::PageQuery;
use crate::error::{AppError, AppResult};
use crate::modules::contacts::models::ContactEntity;
use crate::modules::contacts::repositories::ContactRepository;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct ContactService {
    repo: ContactRepository,
}

impl ContactService {
    pub fn new(repo: ContactRepository) -> Self {
        Self { repo }
    }

    pub async fn list_contacts(
        &self,
        user_id: Uuid,
        search: Option<&str>,
        page: PageQuery,
    ) -> AppResult<(Vec<ContactEntity>, i64)> {
        self.repo.list(user_id, search, page).await
    }

    pub async fn create_contact(
        &self,
        user_id: Uuid,
        full_name: &str,
        email_address: &str,
        phone: Option<&str>,
        company: Option<&str>,
    ) -> AppResult<ContactEntity> {
        if full_name.trim().is_empty() || !email_address.contains('@') {
            return Err(AppError::InvalidInput("Nama dan email kontak wajib valid".into()));
        }
        self.repo
            .create(user_id, full_name.trim(), email_address.trim(), phone, company)
            .await
    }
}
