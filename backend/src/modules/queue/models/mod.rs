use crate::db::orm::Entity;
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[allow(dead_code)]
#[derive(Debug, Clone, FromRow)]
pub struct OutboundQueueEntity {
    pub id: Uuid,
    pub message_id: Uuid,
    pub sender_address: String,
    pub recipient_address: String,
    pub status: String,
    pub retry_count: i32,
    pub max_retries: i32,
    pub next_attempt_at: DateTime<Utc>,
    pub last_error: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl Entity for OutboundQueueEntity {
    const TABLE: &'static str = "outbound_queue";
}
