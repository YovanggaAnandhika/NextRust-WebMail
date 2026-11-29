use crate::db::orm::PageQuery;
use crate::interceptor::AuthContext;
use crate::modules::queue::services::QueueService;
use crate::proto::dkamail::queue::queue_service_server::QueueService as QueueServiceTrait;
use crate::proto::dkamail::queue::{ListQueueJobsRequest, ListQueueJobsResponse, QueueJobItem};
use tonic::{Request, Response, Status};

pub struct QueueGrpcHandler {
    service: QueueService,
    jwt_secret: String,
}

impl QueueGrpcHandler {
    pub fn new(service: QueueService, jwt_secret: String) -> Self {
        Self {
            service,
            jwt_secret,
        }
    }
}

#[tonic::async_trait]
impl QueueServiceTrait for QueueGrpcHandler {
    async fn list_queue_jobs(
        &self,
        request: Request<ListQueueJobsRequest>,
    ) -> Result<Response<ListQueueJobsResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.queue:read")?;

        let req = request.into_inner();
        let status = (!req.status.is_empty()).then_some(req.status.as_str());
        let page = PageQuery {
            page: req.page.max(1),
            per_page: if req.per_page == 0 { 25 } else { req.per_page },
        };
        let (items, total) = self.service.list_jobs(status, page).await?;

        Ok(Response::new(ListQueueJobsResponse {
            items: items
                .into_iter()
                .map(|q| QueueJobItem {
                    id: q.id.to_string(),
                    message_id: q.message_id.to_string(),
                    sender_address: q.sender_address,
                    recipient_address: q.recipient_address,
                    status: q.status,
                    retry_count: q.retry_count,
                    last_error: q.last_error.unwrap_or_default(),
                    next_attempt_at: q.next_attempt_at.to_rfc3339(),
                })
                .collect(),
            total,
        }))
    }
}
