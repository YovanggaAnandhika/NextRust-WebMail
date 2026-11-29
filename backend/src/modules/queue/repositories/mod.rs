pub mod admin;

use crate::db::orm::{BaseRepository, PageQuery};
use crate::error::AppResult;
use crate::modules::queue::models::OutboundQueueEntity;
use sqlx::PgPool;

#[derive(Debug, Clone)]
pub struct QueueRepository {
    repo: BaseRepository<OutboundQueueEntity>,
}

impl QueueRepository {
    pub fn new(pool: PgPool) -> Self {
        Self {
            repo: BaseRepository::new(pool),
        }
    }

    pub async fn list(
        &self,
        status: Option<&str>,
        page: PageQuery,
    ) -> AppResult<(Vec<OutboundQueueEntity>, i64)> {
        let mut count_qb = self.repo.query_builder("SELECT COUNT(*) FROM outbound_queue");
        if let Some(s) = status {
            count_qb.push(" WHERE status = ").push_bind(s);
        }
        let total: i64 = count_qb
            .build_query_scalar()
            .fetch_one(self.repo.pool())
            .await?;

        let mut qb = self.repo.query_builder("SELECT * FROM outbound_queue");
        if let Some(s) = status {
            qb.push(" WHERE status = ").push_bind(s);
        }
        qb.push(" ORDER BY created_at DESC LIMIT ")
            .push_bind(page.limit())
            .push(" OFFSET ")
            .push_bind(page.offset());
        let items = qb
            .build_query_as::<OutboundQueueEntity>()
            .fetch_all(self.repo.pool())
            .await?;
        Ok((items, total))
    }
}
