use crate::interceptor::AuthContext;
use crate::modules::attachments::services::AttachmentService;
use crate::proto::dkamail::attachments::attachment_service_server::AttachmentService as AttachmentServiceTrait;
use crate::proto::dkamail::attachments::{
    DownloadAttachmentRequest, DownloadAttachmentResponse, InitAttachmentUploadRequest,
    InitAttachmentUploadResponse, UploadAttachmentChunkRequest, UploadAttachmentChunkResponse,
};
use tonic::{Request, Response, Status};
use uuid::Uuid;

pub struct AttachmentGrpcHandler {
    service: AttachmentService,
    jwt_secret: String,
}

impl AttachmentGrpcHandler {
    pub fn new(service: AttachmentService, jwt_secret: String) -> Self {
        Self {
            service,
            jwt_secret,
        }
    }
}

#[tonic::async_trait]
impl AttachmentServiceTrait for AttachmentGrpcHandler {
    async fn init_upload(
        &self,
        request: Request<InitAttachmentUploadRequest>,
    ) -> Result<Response<InitAttachmentUploadResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:send")?;

        let req = request.into_inner();
        let mailbox_id = Uuid::parse_str(&req.mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;

        let session_id = self
            .service
            .init_upload(
                mailbox_id,
                &req.filename,
                &req.content_type,
                req.total_size_bytes,
                req.total_chunks,
            )
            .await?;
        Ok(Response::new(InitAttachmentUploadResponse {
            session_id: session_id.to_string(),
        }))
    }

    async fn upload_chunk(
        &self,
        request: Request<UploadAttachmentChunkRequest>,
    ) -> Result<Response<UploadAttachmentChunkResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:send")?;

        let req = request.into_inner();
        let session_id = Uuid::parse_str(&req.session_id)
            .map_err(|_| Status::invalid_argument("session_id UUID tidak valid"))?;
        let (chunk_uuid, completed) = self
            .service
            .upload_chunk(session_id, req.chunk_index, &req.data, &req.sha256_checksum)
            .await?;

        Ok(Response::new(UploadAttachmentChunkResponse {
            chunk_uuid: chunk_uuid.to_string(),
            completed,
        }))
    }

    async fn download_attachment(
        &self,
        request: Request<DownloadAttachmentRequest>,
    ) -> Result<Response<DownloadAttachmentResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:read")?;

        let req = request.into_inner();
        let id = Uuid::parse_str(&req.attachment_id)
            .map_err(|_| Status::invalid_argument("attachment_id UUID tidak valid"))?;
        let (att, data) = self.service.download_attachment(id).await?;

        Ok(Response::new(DownloadAttachmentResponse {
            filename: att.filename,
            content_type: att.content_type,
            data,
        }))
    }
}
