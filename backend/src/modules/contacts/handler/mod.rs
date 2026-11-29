use crate::db::orm::PageQuery;
use crate::interceptor::AuthContext;
use crate::modules::contacts::services::ContactService;
use crate::proto::dkamail::contacts::contact_service_server::ContactService as ContactServiceTrait;
use crate::proto::dkamail::contacts::{
    ContactItem, CreateContactRequest, ListContactsRequest, ListContactsResponse,
};
use tonic::{Request, Response, Status};

pub struct ContactGrpcHandler {
    service: ContactService,
    jwt_secret: String,
}

impl ContactGrpcHandler {
    pub fn new(service: ContactService, jwt_secret: String) -> Self {
        Self {
            service,
            jwt_secret,
        }
    }
}

#[tonic::async_trait]
impl ContactServiceTrait for ContactGrpcHandler {
    async fn list_contacts(
        &self,
        request: Request<ListContactsRequest>,
    ) -> Result<Response<ListContactsResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:read")?;

        let req = request.into_inner();
        let search = (!req.search_query.is_empty()).then_some(req.search_query.as_str());
        let page = PageQuery {
            page: req.page.max(1),
            per_page: if req.per_page == 0 { 25 } else { req.per_page },
        };
        let (items, total) = self.service.list_contacts(ctx.user_id, search, page).await?;

        Ok(Response::new(ListContactsResponse {
            items: items
                .into_iter()
                .map(|c| ContactItem {
                    id: c.id.to_string(),
                    full_name: c.full_name,
                    email_address: c.email_address,
                    phone: c.phone.unwrap_or_default(),
                    company: c.company.unwrap_or_default(),
                })
                .collect(),
            total,
        }))
    }

    async fn create_contact(
        &self,
        request: Request<CreateContactRequest>,
    ) -> Result<Response<ContactItem>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.messages:send")?;

        let req = request.into_inner();
        let phone = (!req.phone.is_empty()).then_some(req.phone.as_str());
        let company = (!req.company.is_empty()).then_some(req.company.as_str());
        let c = self
            .service
            .create_contact(ctx.user_id, &req.full_name, &req.email_address, phone, company)
            .await?;

        Ok(Response::new(ContactItem {
            id: c.id.to_string(),
            full_name: c.full_name,
            email_address: c.email_address,
            phone: c.phone.unwrap_or_default(),
            company: c.company.unwrap_or_default(),
        }))
    }
}
