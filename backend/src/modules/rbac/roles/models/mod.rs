use crate::db::orm::Entity;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct RoleEntity {
    pub id: Uuid,
    pub code: String,
    pub name: String,
    pub scope: String,
    pub description: Option<String>,
    pub is_system: bool,
}

impl Entity for RoleEntity {
    const TABLE: &'static str = "roles";
}
