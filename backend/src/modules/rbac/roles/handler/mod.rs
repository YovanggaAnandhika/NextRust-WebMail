use crate::db::orm::PageQuery;
use crate::interceptor::AuthContext;
use crate::modules::rbac::roles::services::{RoleService, RoleWithPermissions};
use crate::proto::dkamail::rbac::roles::role_service_server::RoleService as RoleServiceTrait;
use crate::proto::dkamail::rbac::roles::{
    AssignUserRoleRequest, AssignUserRoleResponse, CreateRoleRequest, ListRolesRequest,
    ListRolesResponse, RoleItem,
};
use tonic::{Request, Response, Status};
use uuid::Uuid;

pub struct RoleGrpcHandler {
    service: RoleService,
    jwt_secret: String,
}

impl RoleGrpcHandler {
    pub fn new(service: RoleService, jwt_secret: String) -> Self {
        Self {
            service,
            jwt_secret,
        }
    }
}

#[tonic::async_trait]
impl RoleServiceTrait for RoleGrpcHandler {
    async fn list_roles(
        &self,
        request: Request<ListRolesRequest>,
    ) -> Result<Response<ListRolesResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.rbac.roles:read")?;

        let req = request.into_inner();
        let scope = (!req.scope.is_empty()).then_some(req.scope.as_str());
        let page = PageQuery {
            page: req.page.max(1),
            per_page: if req.per_page == 0 { 25 } else { req.per_page },
        };

        let (items, total) = self.service.list_roles(scope, page).await?;
        Ok(Response::new(ListRolesResponse {
            items: items.into_iter().map(to_role_item).collect(),
            total,
        }))
    }

    async fn create_role(
        &self,
        request: Request<CreateRoleRequest>,
    ) -> Result<Response<RoleItem>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.rbac.roles:create")?;

        let req = request.into_inner();
        let desc = (!req.description.is_empty()).then_some(req.description.as_str());
        let created = self
            .service
            .create_role(&req.code, &req.name, &req.scope, desc, &req.permission_codes)
            .await?;
        Ok(Response::new(to_role_item(created)))
    }

    async fn assign_user_role(
        &self,
        request: Request<AssignUserRoleRequest>,
    ) -> Result<Response<AssignUserRoleResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.rbac.roles:assign")?;

        let req = request.into_inner();
        let user_id = Uuid::parse_str(&req.user_id)
            .map_err(|_| Status::invalid_argument("user_id UUID tidak valid"))?;
        let role_id = Uuid::parse_str(&req.role_id)
            .map_err(|_| Status::invalid_argument("role_id UUID tidak valid"))?;

        self.service.assign_user_role(user_id, role_id).await?;
        Ok(Response::new(AssignUserRoleResponse { success: true }))
    }
}

fn to_role_item(item: RoleWithPermissions) -> RoleItem {
    RoleItem {
        id: item.role.id.to_string(),
        code: item.role.code,
        name: item.role.name,
        scope: item.role.scope,
        description: item.role.description.unwrap_or_default(),
        is_system: item.role.is_system,
        permission_codes: item.permission_codes,
    }
}
