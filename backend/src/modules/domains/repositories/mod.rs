use crate::db::orm::{BaseRepository, PageQuery};
use crate::error::AppResult;
use crate::modules::domains::models::{
    DomainDkimKeyEntity, DomainDnsRecordEntity, DomainEntity,
};
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct DomainRepository {
    domains: BaseRepository<DomainEntity>,
    dns_records: BaseRepository<DomainDnsRecordEntity>,
    dkim_keys: BaseRepository<DomainDkimKeyEntity>,
}

impl DomainRepository {
    pub fn new(pool: PgPool) -> Self {
        Self {
            domains: BaseRepository::new(pool.clone()),
            dns_records: BaseRepository::new(pool.clone()),
            dkim_keys: BaseRepository::new(pool),
        }
    }

    pub async fn find_by_id(&self, id: Uuid) -> AppResult<Option<DomainEntity>> {
        self.domains.find_by_id(id).await
    }

    pub async fn list(&self, page: PageQuery) -> AppResult<(Vec<DomainEntity>, i64)> {
        let total = self.domains.count_all().await?;
        let mut qb = self
            .domains
            .query_builder("SELECT * FROM domains ORDER BY created_at DESC LIMIT ");
        qb.push_bind(page.limit())
            .push(" OFFSET ")
            .push_bind(page.offset());
        let items = qb
            .build_query_as::<DomainEntity>()
            .fetch_all(self.domains.pool())
            .await?;
        Ok((items, total))
    }

    pub async fn create_domain(
        &self,
        name: &str,
        mail_host: &str,
        cloudflare_zone_id: Option<&str>,
    ) -> AppResult<DomainEntity> {
        let mut qb = self.domains.query_builder(
            "INSERT INTO domains (name, mail_host, cloudflare_zone_id) VALUES (",
        );
        qb.push_bind(name)
            .push(", ")
            .push_bind(mail_host)
            .push(", ")
            .push_bind(cloudflare_zone_id)
            .push(") RETURNING *");
        let item = qb
            .build_query_as::<DomainEntity>()
            .fetch_one(self.domains.pool())
            .await?;
        Ok(item)
    }

    pub async fn update_domain(
        &self,
        domain_id: Uuid,
        mail_host: &str,
        cloudflare_zone_id: Option<&str>,
        is_active: bool,
    ) -> AppResult<DomainEntity> {
        let item = sqlx::query_as::<_, DomainEntity>(
            "UPDATE domains SET mail_host = $1, cloudflare_zone_id = $2, is_active = $3, updated_at = NOW() WHERE id = $4 RETURNING *",
        )
        .bind(mail_host)
        .bind(cloudflare_zone_id)
        .bind(is_active)
        .bind(domain_id)
        .fetch_one(self.domains.pool())
        .await?;
        Ok(item)
    }

    pub async fn delete_domain(&self, domain_id: Uuid) -> AppResult<bool> {
        let res = sqlx::query("DELETE FROM domains WHERE id = $1")
            .bind(domain_id)
            .execute(self.domains.pool())
            .await?;
        Ok(res.rows_affected() > 0)
    }

    pub async fn insert_dkim_key(
        &self,
        domain_id: Uuid,
        selector: &str,
        public_key_txt: &str,
        encrypted_private_key: &str,
    ) -> AppResult<DomainDkimKeyEntity> {
        let mut qb = self.dkim_keys.query_builder(
            "INSERT INTO domain_dkim_keys (domain_id, selector, public_key_txt, encrypted_private_key) VALUES (",
        );
        qb.push_bind(domain_id)
            .push(", ")
            .push_bind(selector)
            .push(", ")
            .push_bind(public_key_txt)
            .push(", ")
            .push_bind(encrypted_private_key)
            .push(") RETURNING *");
        let row = qb
            .build_query_as::<DomainDkimKeyEntity>()
            .fetch_one(self.dkim_keys.pool())
            .await?;
        Ok(row)
    }

    pub async fn insert_dns_record(
        &self,
        domain_id: Uuid,
        record_type: &str,
        host_name: &str,
        record_value: &str,
        priority: Option<i32>,
        proxied: bool,
    ) -> AppResult<DomainDnsRecordEntity> {
        let mut qb = self.dns_records.query_builder(
            "INSERT INTO domain_dns_records (domain_id, record_type, host_name, record_value, priority, proxied) VALUES (",
        );
        qb.push_bind(domain_id)
            .push(", ")
            .push_bind(record_type)
            .push(", ")
            .push_bind(host_name)
            .push(", ")
            .push_bind(record_value)
            .push(", ")
            .push_bind(priority)
            .push(", ")
            .push_bind(proxied)
            .push(") RETURNING *");
        let row = qb
            .build_query_as::<DomainDnsRecordEntity>()
            .fetch_one(self.dns_records.pool())
            .await?;
        Ok(row)
    }

    pub async fn list_dns_records(&self, domain_id: Uuid) -> AppResult<Vec<DomainDnsRecordEntity>> {
        let mut qb = self
            .dns_records
            .query_builder("SELECT * FROM domain_dns_records WHERE domain_id = ");
        qb.push_bind(domain_id).push(" ORDER BY created_at ASC");
        let rows = qb
            .build_query_as::<DomainDnsRecordEntity>()
            .fetch_all(self.dns_records.pool())
            .await?;
        Ok(rows)
    }

    pub async fn update_dns_verification(&self, record_id: Uuid, verified: bool) -> AppResult<()> {
        sqlx::query(
            "UPDATE domain_dns_records SET is_verified = $1, last_checked_at = NOW() WHERE id = $2",
        )
        .bind(verified)
        .bind(record_id)
        .execute(self.dns_records.pool())
        .await?;
        Ok(())
    }

    pub async fn mark_domain_verified(&self, domain_id: Uuid, verified: bool) -> AppResult<()> {
        sqlx::query("UPDATE domains SET is_verified = $1, updated_at = NOW() WHERE id = $2")
            .bind(verified)
            .bind(domain_id)
            .execute(self.domains.pool())
            .await?;
        Ok(())
    }
}
