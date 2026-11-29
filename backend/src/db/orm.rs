use crate::error::AppResult;
use sqlx::postgres::PgRow;
use sqlx::{FromRow, PgPool, Postgres, QueryBuilder};
use std::marker::PhantomData;
use uuid::Uuid;

/// Kontrak Entity untuk ORM by code di atas sqlx.
pub trait Entity: for<'r> FromRow<'r, PgRow> + Send + Sync + Unpin {
    const TABLE: &'static str;
    const PK: &'static str = "id";
}

#[derive(Debug, Clone)]
pub struct PageQuery {
    pub page: u32,
    pub per_page: u32,
}

impl PageQuery {
    pub fn offset(&self) -> i64 {
        let p = self.page.max(1) - 1;
        i64::from(p) * i64::from(self.per_page.clamp(1, 200))
    }

    pub fn limit(&self) -> i64 {
        i64::from(self.per_page.clamp(1, 200))
    }
}

/// Generic Repository berbasis sqlx tanpa ORM eksternal.
#[derive(Debug, Clone)]
pub struct BaseRepository<T: Entity> {
    pool: PgPool,
    _marker: PhantomData<T>,
}

impl<T: Entity> BaseRepository<T> {
    pub fn new(pool: PgPool) -> Self {
        Self {
            pool,
            _marker: PhantomData,
        }
    }

    pub fn pool(&self) -> &PgPool {
        &self.pool
    }

    pub async fn find_by_id(&self, id: Uuid) -> AppResult<Option<T>> {
        let sql = format!("SELECT * FROM {} WHERE {} = $1 LIMIT 1", T::TABLE, T::PK);
        let row = sqlx::query_as::<_, T>(&sql)
            .bind(id)
            .fetch_optional(&self.pool)
            .await?;
        Ok(row)
    }

    pub async fn count_all(&self) -> AppResult<i64> {
        let sql = format!("SELECT COUNT(*) FROM {}", T::TABLE);
        let count: i64 = sqlx::query_scalar(&sql).fetch_one(&self.pool).await?;
        Ok(count)
    }

    pub fn query_builder<'a>(&self, base_sql: &'a str) -> QueryBuilder<'a, Postgres> {
        QueryBuilder::<Postgres>::new(base_sql)
    }
}
