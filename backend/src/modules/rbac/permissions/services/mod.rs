use crate::error::AppResult;
use crate::modules::rbac::permissions::models::PermissionEntity;
use crate::modules::rbac::permissions::repositories::PermissionRepository;

#[derive(Debug, Clone)]
pub struct PermissionService {
    repo: PermissionRepository,
}

impl PermissionService {
    pub fn new(repo: PermissionRepository) -> Self {
        Self { repo }
    }

    pub async fn list_permissions(&self, scope: Option<&str>) -> AppResult<Vec<PermissionEntity>> {
        self.repo.list(scope).await
    }
}
