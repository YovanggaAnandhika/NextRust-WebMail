use crate::db::orm::PageQuery;
use crate::interceptor::AuthContext;
use crate::modules::mailboxes::services::{MailboxService, MailboxWithQuota};
use crate::proto::dkamail::mailboxes::mailbox_service_server::MailboxService as MailboxServiceTrait;
use crate::proto::dkamail::mailboxes::{
    CreateAppPasswordRequest, CreateAppPasswordResponse, CreateMailboxRequest, ListMailboxesRequest,
    ListMailboxesResponse, MailboxItem,
};
use tonic::{Request, Response, Status};
use uuid::Uuid;

pub struct MailboxGrpcHandler {
    service: MailboxService,
    jwt_secret: String,
}

impl MailboxGrpcHandler {
    pub fn new(service: MailboxService, jwt_secret: String) -> Self {
        Self {
            service,
            jwt_secret,
        }
    }
}

#[tonic::async_trait]
impl MailboxServiceTrait for MailboxGrpcHandler {
    async fn list_mailboxes(
        &self,
        request: Request<ListMailboxesRequest>,
    ) -> Result<Response<ListMailboxesResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:read")?;

        let req = request.into_inner();
        let page = PageQuery {
            page: req.page.max(1),
            per_page: if req.per_page == 0 { 25 } else { req.per_page },
        };
        let (items, total) = self.service.list_for_user(ctx.user_id, page).await?;
        Ok(Response::new(ListMailboxesResponse {
            items: items.into_iter().map(to_mailbox_item).collect(),
            total,
        }))
    }

    async fn create_mailbox(
        &self,
        request: Request<CreateMailboxRequest>,
    ) -> Result<Response<MailboxItem>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("domain.mailboxes:create")?;

        let req = request.into_inner();
        let user_id = if req.user_id.is_empty() {
            ctx.user_id
        } else {
            Uuid::parse_str(&req.user_id)
                .map_err(|_| Status::invalid_argument("user_id UUID tidak valid"))?
        };
        let domain_id = Uuid::parse_str(&req.domain_id)
            .map_err(|_| Status::invalid_argument("domain_id UUID tidak valid"))?;

        let created = self
            .service
            .create_mailbox(
                user_id,
                domain_id,
                &req.local_part,
                &req.display_name,
                req.storage_limit_bytes,
            )
            .await?;
        Ok(Response::new(to_mailbox_item(created)))
    }

    async fn create_app_password(
        &self,
        request: Request<CreateAppPasswordRequest>,
    ) -> Result<Response<CreateAppPasswordResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.settings:write")?;

        let req = request.into_inner();
        let mailbox_id = Uuid::parse_str(&req.mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;
        let (id, label, plain_password) = self
            .service
            .create_app_password(ctx.user_id, mailbox_id, &req.label)
            .await?;

        Ok(Response::new(CreateAppPasswordResponse {
            id: id.to_string(),
            label,
            plain_password,
        }))
    }
}

fn to_mailbox_item(item: MailboxWithQuota) -> MailboxItem {
    let (limit, used) = item
        .quota
        .map(|q| (q.storage_limit_bytes, q.storage_used_bytes))
        .unwrap_or((5_368_709_120, 0));
    MailboxItem {
        id: item.mailbox.id.to_string(),
        user_id: item.mailbox.user_id.to_string(),
        domain_id: item.mailbox.domain_id.to_string(),
        email_address: item.mailbox.email_address,
        display_name: item.mailbox.display_name,
        is_active: item.mailbox.is_active,
        storage_limit_bytes: limit,
        storage_used_bytes: used,
    }
}
