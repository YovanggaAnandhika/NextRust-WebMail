use crate::db::orm::PageQuery;
use crate::interceptor::AuthContext;
use crate::modules::queue::services::QueueService;
use crate::proto::dkamail::queue::queue_service_server::QueueService as QueueServiceTrait;
use crate::proto::dkamail::queue::{
    AuditLogItem, CertificateItem, EmptyRequest, ListAuditLogsResponse,
    ListCertificatesResponse, ListQueueJobsRequest, ListQueueJobsResponse, QueueJobItem,
    SaveCertificateRequest, ServerStatsResponse,
};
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

    async fn get_server_stats(
        &self,
        request: Request<EmptyRequest>,
    ) -> Result<Response<ServerStatsResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.queue:read")?;
        let s = self.service.get_server_stats().await?;
        Ok(Response::new(ServerStatsResponse {
            total_domains: s.total_domains,
            total_mailboxes: s.total_mailboxes,
            total_messages: s.total_messages,
            pending_queue: s.pending_queue,
            sent_queue: s.sent_queue,
            failed_queue: s.failed_queue,
        }))
    }

    async fn list_certificates(
        &self,
        request: Request<EmptyRequest>,
    ) -> Result<Response<ListCertificatesResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.queue:read")?;
        let rows = self.service.list_certificates().await?;
        Ok(Response::new(ListCertificatesResponse {
            items: rows
                .into_iter()
                .map(|c| CertificateItem {
                    id: c.id.to_string(),
                    common_name: c.common_name,
                    is_active: c.is_active,
                    expires_at: c.expires_at.map(|d| d.to_rfc3339()).unwrap_or_default(),
                })
                .collect(),
        }))
    }

    async fn save_certificate(
        &self,
        request: Request<SaveCertificateRequest>,
    ) -> Result<Response<CertificateItem>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.domains:write")?;
        let req = request.into_inner();
        let c = self
            .service
            .save_certificate(&req.common_name, &req.cert_pem, &req.key_pem)
            .await?;
        Ok(Response::new(CertificateItem {
            id: c.id.to_string(),
            common_name: c.common_name,
            is_active: c.is_active,
            expires_at: c.expires_at.map(|d| d.to_rfc3339()).unwrap_or_default(),
        }))
    }

    async fn list_audit_logs(
        &self,
        request: Request<EmptyRequest>,
    ) -> Result<Response<ListAuditLogsResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.queue:read")?;
        let rows = self.service.list_audit_logs().await?;
        Ok(Response::new(ListAuditLogsResponse {
            items: rows
                .into_iter()
                .map(|a| AuditLogItem {
                    id: a.id.to_string(),
                    action: a.action,
                    resource_type: a.resource_type,
                    ip_address: a.ip_address.unwrap_or_default(),
                    created_at: a.created_at.to_rfc3339(),
                })
                .collect(),
        }))
    }
}
