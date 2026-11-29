use crate::db::orm::Entity;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct DomainEntity {
    pub id: Uuid,
    pub name: String,
    pub mail_host: String,
    pub cloudflare_zone_id: Option<String>,
    pub is_verified: bool,
    pub is_active: bool,
}

impl Entity for DomainEntity {
    const TABLE: &'static str = "domains";
}

#[derive(Debug, Clone, FromRow)]
pub struct DomainDnsRecordEntity {
    pub id: Uuid,
    pub record_type: String,
    pub host_name: String,
    pub record_value: String,
    pub priority: Option<i32>,
    pub proxied: bool,
    pub is_verified: bool,
}

impl Entity for DomainDnsRecordEntity {
    const TABLE: &'static str = "domain_dns_records";
}

#[derive(Debug, Clone, FromRow)]
pub struct DomainDkimKeyEntity {}

impl Entity for DomainDkimKeyEntity {
    const TABLE: &'static str = "domain_dkim_keys";
}
