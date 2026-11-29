use crate::db::orm::Entity;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct UserEntity {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
    pub password_hash: String,
    pub is_active: bool,
}

impl Entity for UserEntity {
    const TABLE: &'static str = "users";
}

#[derive(Debug, Clone, FromRow)]
pub struct UserSessionEntity {
    pub user_id: Uuid,
    pub user_agent: Option<String>,
    pub ip_address: Option<String>,
}

impl Entity for UserSessionEntity {
    const TABLE: &'static str = "user_sessions";
}
