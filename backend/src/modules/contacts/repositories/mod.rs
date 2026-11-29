use crate::db::orm::{BaseRepository, PageQuery};
use crate::error::AppResult;
use crate::modules::contacts::models::ContactEntity;
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct ContactRepository {
    repo: BaseRepository<ContactEntity>,
}

impl ContactRepository {
    pub fn new(pool: PgPool) -> Self {
        Self {
            repo: BaseRepository::new(pool),
        }
    }

    pub async fn list(
        &self,
        user_id: Uuid,
        search: Option<&str>,
        page: PageQuery,
    ) -> AppResult<(Vec<ContactEntity>, i64)> {
        let mut count_qb = self
            .repo
            .query_builder("SELECT COUNT(*) FROM contacts WHERE user_id = ");
        count_qb.push_bind(user_id);
        if let Some(q) = search {
            let pat = format!("%{q}%");
            count_qb
                .push(" AND (full_name ILIKE ")
                .push_bind(pat.clone())
                .push(" OR email_address ILIKE ")
                .push_bind(pat)
                .push(")");
        }
        let total: i64 = count_qb
            .build_query_scalar()
            .fetch_one(self.repo.pool())
            .await?;

        let mut qb = self
            .repo
            .query_builder("SELECT * FROM contacts WHERE user_id = ");
        qb.push_bind(user_id);
        if let Some(q) = search {
            let pat = format!("%{q}%");
            qb.push(" AND (full_name ILIKE ")
                .push_bind(pat.clone())
                .push(" OR email_address ILIKE ")
                .push_bind(pat)
                .push(")");
        }
        qb.push(" ORDER BY created_at DESC LIMIT ")
            .push_bind(page.limit())
            .push(" OFFSET ")
            .push_bind(page.offset());

        let items = qb
            .build_query_as::<ContactEntity>()
            .fetch_all(self.repo.pool())
            .await?;
        Ok((items, total))
    }

    pub async fn create(
        &self,
        user_id: Uuid,
        full_name: &str,
        email_address: &str,
        phone: Option<&str>,
        company: Option<&str>,
    ) -> AppResult<ContactEntity> {
        let row = sqlx::query_as::<_, ContactEntity>(
            r#"
            INSERT INTO contacts (user_id, full_name, email_address, phone, company)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
            "#,
        )
        .bind(user_id)
        .bind(full_name)
        .bind(email_address)
        .bind(phone)
        .bind(company)
        .fetch_one(self.repo.pool())
        .await?;
        Ok(row)
    }
}
