use crate::db::orm::Entity;
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[allow(dead_code)]
#[derive(Debug, Clone, FromRow)]
pub struct PermissionEntity {
    pub id: Uuid,
    pub code: String,
    pub scope: String,
    pub description: Option<String>,
    pub created_at: DateTime<Utc>,
}

impl Entity for PermissionEntity {
    const TABLE: &'static str = "permissions";
}
