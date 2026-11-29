use crate::db::orm::PageQuery;
use crate::interceptor::AuthContext;
use crate::modules::messages::services::{MessageService, SendMailInput};
use crate::proto::dkamail::messages::message_service_server::MessageService as MessageServiceTrait;
use crate::proto::dkamail::messages::{
    BulkUpdateThreadFlagsRequest, CreateFolderRequest, DeleteFolderRequest, DeleteFolderResponse,
    FolderItem, GetFolderCountsRequest, GetFolderCountsResponse, GetThreadRequest,
    GetThreadResponse, ListFoldersRequest, ListFoldersResponse, ListThreadsRequest,
    ListThreadsResponse, MessageDetail, RecipientInfo, SendMailRequest, SendMailResponse,
    ThreadSummary, UpdateThreadFlagsRequest, UpdateThreadFlagsResponse,
};
use tonic::{Request, Response, Status};
use uuid::Uuid;

pub struct MessageGrpcHandler {
    service: MessageService,
    jwt_secret: String,
}

impl MessageGrpcHandler {
    pub fn new(service: MessageService, jwt_secret: String) -> Self {
        Self {
            service,
            jwt_secret,
        }
    }
}

#[tonic::async_trait]
impl MessageServiceTrait for MessageGrpcHandler {
    async fn list_threads(
        &self,
        request: Request<ListThreadsRequest>,
    ) -> Result<Response<ListThreadsResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:read")?;

        let req = request.into_inner();
        let mailbox_id = Uuid::parse_str(&req.mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;
        let folder = if req.folder_slug.is_empty() { "inbox" } else { &req.folder_slug };
        let search = (!req.search_query.is_empty()).then_some(req.search_query.as_str());
        let filter_mode = (!req.filter_mode.is_empty()).then_some(req.filter_mode.as_str());
        let page = PageQuery {
            page: req.page.max(1),
            per_page: if req.per_page == 0 { 25 } else { req.per_page },
        };

        let (threads, total) = self
            .service
            .list_threads(mailbox_id, folder, search, filter_mode, page)
            .await?;
        Ok(Response::new(ListThreadsResponse {
            items: threads
                .into_iter()
                .map(|t| ThreadSummary {
                    id: t.id.to_string(),
                    subject: t.subject_normalized,
                    snippet: t.snippet,
                    message_count: t.message_count,
                    unread_count: t.unread_count,
                    is_starred: t.is_starred,
                    last_message_at: t.last_message_at.to_rfc3339(),
                    sender_preview: String::new(),
                })
                .collect(),
            total,
        }))
    }

    async fn get_thread(
        &self,
        request: Request<GetThreadRequest>,
    ) -> Result<Response<GetThreadResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:read")?;

        let req = request.into_inner();
        let thread_id = Uuid::parse_str(&req.thread_id)
            .map_err(|_| Status::invalid_argument("thread_id UUID tidak valid"))?;
        let (t, msgs) = self.service.get_thread(thread_id).await?;

        Ok(Response::new(GetThreadResponse {
            thread: Some(ThreadSummary {
                id: t.id.to_string(),
                subject: t.subject_normalized,
                snippet: t.snippet,
                message_count: t.message_count,
                unread_count: t.unread_count,
                is_starred: t.is_starred,
                last_message_at: t.last_message_at.to_rfc3339(),
                sender_preview: String::new(),
            }),
            messages: msgs
                .into_iter()
                .map(|m| MessageDetail {
                    id: m.entity.id.to_string(),
                    thread_id: m.entity.thread_id.to_string(),
                    rfc_message_id: m.entity.rfc_message_id,
                    subject: m.entity.subject,
                    body_text: m.body_text,
                    body_html: m.body_html,
                    received_at: m.entity.received_at.to_rfc3339(),
                    recipients: m
                        .recipients
                        .into_iter()
                        .map(|r| RecipientInfo {
                            recipient_type: r.recipient_type,
                            display_name: r.display_name.unwrap_or_default(),
                            email_address: r.email_address,
                        })
                        .collect(),
                    flags: m.flags,
                })
                .collect(),
        }))
    }

    async fn send_mail(
        &self,
        request: Request<SendMailRequest>,
    ) -> Result<Response<SendMailResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:send")?;

        let req = request.into_inner();
        let mailbox_id = Uuid::parse_str(&req.mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;
        let reply_to = (!req.in_reply_to.is_empty()).then_some(req.in_reply_to.as_str());

        let (message_id, thread_id) = self
            .service
            .send_mail(SendMailInput {
                mailbox_id,
                to_addresses: &req.to_addresses,
                cc_addresses: &req.cc_addresses,
                bcc_addresses: &req.bcc_addresses,
                subject: &req.subject,
                body_text: &req.body_text,
                body_html: &req.body_html,
                in_reply_to: reply_to,
            })
            .await?;

        Ok(Response::new(SendMailResponse {
            message_id: message_id.to_string(),
            thread_id: thread_id.to_string(),
            status: "queued".into(),
        }))
    }

    async fn update_thread_flags(
        &self,
        request: Request<UpdateThreadFlagsRequest>,
    ) -> Result<Response<UpdateThreadFlagsResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:read")?;

        let req = request.into_inner();
        let thread_id = Uuid::parse_str(&req.thread_id)
            .map_err(|_| Status::invalid_argument("thread_id UUID tidak valid"))?;
        let folder = (!req.move_to_folder_slug.is_empty()).then_some(req.move_to_folder_slug.as_str());

        self.service
            .update_thread_flags(
                thread_id,
                req.mark_read,
                req.mark_unread,
                req.toggle_star,
                folder,
            )
            .await?;
        Ok(Response::new(UpdateThreadFlagsResponse { success: true }))
    }

    async fn bulk_update_thread_flags(
        &self,
        request: Request<BulkUpdateThreadFlagsRequest>,
    ) -> Result<Response<UpdateThreadFlagsResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:read")?;

        let req = request.into_inner();
        let ids: Vec<Uuid> = req
            .thread_ids
            .iter()
            .filter_map(|s| Uuid::parse_str(s).ok())
            .collect();
        let folder = (!req.move_to_folder_slug.is_empty()).then_some(req.move_to_folder_slug.as_str());

        self.service
            .bulk_update_thread_flags(&ids, req.mark_read, req.mark_unread, req.toggle_star, folder)
            .await?;
        Ok(Response::new(UpdateThreadFlagsResponse { success: true }))
    }

    async fn get_folder_counts(
        &self,
        request: Request<GetFolderCountsRequest>,
    ) -> Result<Response<GetFolderCountsResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:read")?;

        let req = request.into_inner();
        let mailbox_id = Uuid::parse_str(&req.mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;
        let unread_counts = self.service.get_folder_counts(mailbox_id).await?;
        Ok(Response::new(GetFolderCountsResponse { unread_counts }))
    }

    async fn list_folders(
        &self,
        request: Request<ListFoldersRequest>,
    ) -> Result<Response<ListFoldersResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:read")?;
        let mailbox_id = Uuid::parse_str(&request.into_inner().mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;
        let items = self.service.list_folders(mailbox_id).await?;
        Ok(Response::new(ListFoldersResponse {
            items: items
                .into_iter()
                .map(|f| FolderItem {
                    id: f.id.to_string(),
                    name: f.name,
                    slug: f.slug,
                    system_role: f.system_role.unwrap_or_default(),
                    color: f.color.unwrap_or_default(),
                })
                .collect(),
        }))
    }

    async fn create_folder(
        &self,
        request: Request<CreateFolderRequest>,
    ) -> Result<Response<FolderItem>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.settings:write")?;
        let req = request.into_inner();
        let mailbox_id = Uuid::parse_str(&req.mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;
        let color = (!req.color.is_empty()).then_some(req.color.as_str());
        let f = self.service.create_folder(mailbox_id, &req.name, color).await?;
        Ok(Response::new(FolderItem {
            id: f.id.to_string(),
            name: f.name,
            slug: f.slug,
            system_role: f.system_role.unwrap_or_default(),
            color: f.color.unwrap_or_default(),
        }))
    }

    async fn delete_folder(
        &self,
        request: Request<DeleteFolderRequest>,
    ) -> Result<Response<DeleteFolderResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.settings:write")?;
        let req = request.into_inner();
        let mailbox_id = Uuid::parse_str(&req.mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;
        let folder_id = Uuid::parse_str(&req.folder_id)
            .map_err(|_| Status::invalid_argument("folder_id UUID tidak valid"))?;
        let success = self.service.delete_folder(mailbox_id, folder_id).await?;
        Ok(Response::new(DeleteFolderResponse { success }))
    }
}
