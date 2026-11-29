use crate::db::orm::PageQuery;
use crate::interceptor::AuthContext;
use crate::modules::domains::services::{DomainService, DomainWithDns};
use crate::proto::dkamail::domains::domain_service_server::DomainService as DomainServiceTrait;
use crate::proto::dkamail::domains::{
    CreateDomainRequest, DeleteDomainRequest, DeleteDomainResponse, DomainDnsRecord, DomainItem,
    ListDomainsRequest, ListDomainsResponse, UpdateDomainRequest, VerifyDomainDnsRequest,
};
use tonic::{Request, Response, Status};
use uuid::Uuid;

pub struct DomainGrpcHandler {
    service: DomainService,
    jwt_secret: String,
}

impl DomainGrpcHandler {
    pub fn new(service: DomainService, jwt_secret: String) -> Self {
        Self {
            service,
            jwt_secret,
        }
    }
}

#[tonic::async_trait]
impl DomainServiceTrait for DomainGrpcHandler {
    async fn list_domains(
        &self,
        request: Request<ListDomainsRequest>,
    ) -> Result<Response<ListDomainsResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.domains:read")?;

        let req = request.into_inner();
        let page = PageQuery {
            page: req.page.max(1),
            per_page: if req.per_page == 0 { 25 } else { req.per_page },
        };
        let (items, total) = self.service.list_domains(page).await?;
        Ok(Response::new(ListDomainsResponse {
            items: items.into_iter().map(to_domain_item).collect(),
            total,
        }))
    }

    async fn create_domain(
        &self,
        request: Request<CreateDomainRequest>,
    ) -> Result<Response<DomainItem>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.domains:create")?;

        let req = request.into_inner();
        let zone = (!req.cloudflare_zone_id.is_empty()).then_some(req.cloudflare_zone_id.as_str());
        let created = self
            .service
            .create_domain(&req.name, &req.mail_host, &req.mail_server_ip, zone)
            .await?;
        Ok(Response::new(to_domain_item(created)))
    }

    async fn verify_domain_dns(
        &self,
        request: Request<VerifyDomainDnsRequest>,
    ) -> Result<Response<DomainItem>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.domains:read")?;

        let req = request.into_inner();
        let domain_id = Uuid::parse_str(&req.domain_id)
            .map_err(|_| Status::invalid_argument("domain_id UUID tidak valid"))?;
        let verified = self.service.verify_domain_dns(domain_id).await?;
        Ok(Response::new(to_domain_item(verified)))
    }

    async fn update_domain(
        &self,
        request: Request<UpdateDomainRequest>,
    ) -> Result<Response<DomainItem>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.domains:write")?;
        let req = request.into_inner();
        let domain_id = Uuid::parse_str(&req.domain_id)
            .map_err(|_| Status::invalid_argument("domain_id UUID tidak valid"))?;
        let zone = (!req.cloudflare_zone_id.is_empty()).then_some(req.cloudflare_zone_id.as_str());
        let updated = self
            .service
            .update_domain(domain_id, &req.mail_host, zone, req.is_active)
            .await?;
        Ok(Response::new(to_domain_item(updated)))
    }

    async fn delete_domain(
        &self,
        request: Request<DeleteDomainRequest>,
    ) -> Result<Response<DeleteDomainResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.domains:delete")?;
        let domain_id = Uuid::parse_str(&request.into_inner().domain_id)
            .map_err(|_| Status::invalid_argument("domain_id UUID tidak valid"))?;
        let success = self.service.delete_domain(domain_id).await?;
        Ok(Response::new(DeleteDomainResponse { success }))
    }
}

fn to_domain_item(item: DomainWithDns) -> DomainItem {
    DomainItem {
        id: item.domain.id.to_string(),
        name: item.domain.name,
        mail_host: item.domain.mail_host,
        cloudflare_zone_id: item.domain.cloudflare_zone_id.unwrap_or_default(),
        is_verified: item.domain.is_verified,
        is_active: item.domain.is_active,
        dns_records: item
            .dns_records
            .into_iter()
            .map(|r| DomainDnsRecord {
                id: r.id.to_string(),
                record_type: r.record_type,
                host_name: r.host_name,
                record_value: r.record_value,
                priority: r.priority.unwrap_or(0),
                proxied: r.proxied,
                is_verified: r.is_verified,
            })
            .collect(),
    }
}
