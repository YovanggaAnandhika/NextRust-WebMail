use crate::db::orm::Entity;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct ContactEntity {
    pub id: Uuid,
    pub full_name: String,
    pub email_address: String,
    pub phone: Option<String>,
    pub company: Option<String>,
}

impl Entity for ContactEntity {
    const TABLE: &'static str = "contacts";
}
