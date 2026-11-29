pub mod admin;

use crate::db::orm::PageQuery;
use crate::error::AppResult;
use crate::modules::queue::models::OutboundQueueEntity;
use crate::modules::queue::repositories::QueueRepository;

#[derive(Debug, Clone)]
pub struct QueueService {
    repo: QueueRepository,
}

impl QueueService {
    pub fn new(repo: QueueRepository) -> Self {
        Self { repo }
    }

    pub async fn list_jobs(
        &self,
        status: Option<&str>,
        page: PageQuery,
    ) -> AppResult<(Vec<OutboundQueueEntity>, i64)> {
        self.repo.list(status, page).await
    }
}
