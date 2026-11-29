use crate::db::orm::PageQuery;
use crate::error::{AppError, AppResult};
use crate::modules::rbac::roles::models::RoleEntity;
use crate::modules::rbac::roles::repositories::RoleRepository;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct RoleWithPermissions {
    pub role: RoleEntity,
    pub permission_codes: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct RoleService {
    repo: RoleRepository,
}

impl RoleService {
    pub fn new(repo: RoleRepository) -> Self {
        Self { repo }
    }

    pub async fn list_roles(
        &self,
        scope: Option<&str>,
        page: PageQuery,
    ) -> AppResult<(Vec<RoleWithPermissions>, i64)> {
        let (roles, total) = self.repo.list(scope, page).await?;
        let mut out = Vec::with_capacity(roles.len());
        for role in roles {
            let permission_codes = self.repo.list_role_permissions(role.id).await?;
            out.push(RoleWithPermissions {
                role,
                permission_codes,
            });
        }
        Ok((out, total))
    }

    pub async fn ensure_role(
        &self,
        code: &str,
        name: &str,
        scope: &str,
        is_system: bool,
        permission_codes: &[String],
    ) -> AppResult<RoleEntity> {
        if let Some(existing) = self.repo.find_by_code(code).await? {
            self.repo
                .sync_role_permissions(existing.id, permission_codes)
                .await?;
            return Ok(existing);
        }
        let role = self
            .repo
            .create_role(code, name, scope, None, is_system)
            .await?;
        self.repo
            .sync_role_permissions(role.id, permission_codes)
            .await?;
        Ok(role)
    }

    pub async fn create_role(
        &self,
        code: &str,
        name: &str,
        scope: &str,
        description: Option<&str>,
        permission_codes: &[String],
    ) -> AppResult<RoleWithPermissions> {
        if !matches!(scope, "application" | "domain" | "mailbox") {
            return Err(AppError::InvalidInput("Scope role tidak valid".into()));
        }
        let role = self
            .repo
            .create_role(code.trim(), name.trim(), scope, description, false)
            .await?;
        if !permission_codes.is_empty() {
            self.repo
                .sync_role_permissions(role.id, permission_codes)
                .await?;
        }
        let assigned = self.repo.list_role_permissions(role.id).await?;
        Ok(RoleWithPermissions {
            role,
            permission_codes: assigned,
        })
    }

    pub async fn assign_user_role(&self, user_id: Uuid, role_id: Uuid) -> AppResult<()> {
        self.repo.assign_user_role(user_id, role_id).await
    }
}
