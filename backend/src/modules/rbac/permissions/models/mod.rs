use crate::db::orm::Entity;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct PermissionEntity {
    pub id: Uuid,
    pub code: String,
    pub scope: String,
    pub description: Option<String>,
}

impl Entity for PermissionEntity {
    const TABLE: &'static str = "permissions";
}
