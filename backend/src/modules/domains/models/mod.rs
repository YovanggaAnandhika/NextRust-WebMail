use crate::db::orm::Entity;
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[allow(dead_code)]
#[derive(Debug, Clone, FromRow)]
pub struct DomainEntity {
    pub id: Uuid,
    pub name: String,
    pub mail_host: String,
    pub cloudflare_zone_id: Option<String>,
    pub is_verified: bool,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl Entity for DomainEntity {
    const TABLE: &'static str = "domains";
}

#[allow(dead_code)]
#[derive(Debug, Clone, FromRow)]
pub struct DomainDnsRecordEntity {
    pub id: Uuid,
    pub domain_id: Uuid,
    pub record_type: String,
    pub host_name: String,
    pub record_value: String,
    pub priority: Option<i32>,
    pub proxied: bool,
    pub is_verified: bool,
    pub last_checked_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

impl Entity for DomainDnsRecordEntity {
    const TABLE: &'static str = "domain_dns_records";
}

#[allow(dead_code)]
#[derive(Debug, Clone, FromRow)]
pub struct DomainDkimKeyEntity {
    pub id: Uuid,
    pub domain_id: Uuid,
    pub selector: String,
    pub algorithm: String,
    pub public_key_txt: String,
    pub encrypted_private_key: String,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
}

impl Entity for DomainDkimKeyEntity {
    const TABLE: &'static str = "domain_dkim_keys";
}
