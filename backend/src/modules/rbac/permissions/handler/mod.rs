use crate::interceptor::AuthContext;
use crate::modules::rbac::permissions::services::PermissionService;
use crate::proto::dkamail::rbac::permissions::permission_service_server::PermissionService as PermissionServiceTrait;
use crate::proto::dkamail::rbac::permissions::{
    ListPermissionsRequest, ListPermissionsResponse, PermissionItem,
};
use tonic::{Request, Response, Status};

pub struct PermissionGrpcHandler {
    service: PermissionService,
    jwt_secret: String,
}

impl PermissionGrpcHandler {
    pub fn new(service: PermissionService, jwt_secret: String) -> Self {
        Self {
            service,
            jwt_secret,
        }
    }
}

#[tonic::async_trait]
impl PermissionServiceTrait for PermissionGrpcHandler {
    async fn list_permissions(
        &self,
        request: Request<ListPermissionsRequest>,
    ) -> Result<Response<ListPermissionsResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("sys.rbac.permissions:read")?;

        let req = request.into_inner();
        let scope = (!req.scope.is_empty()).then_some(req.scope.as_str());
        let items = self.service.list_permissions(scope).await?;

        Ok(Response::new(ListPermissionsResponse {
            items: items
                .into_iter()
                .map(|p| PermissionItem {
                    id: p.id.to_string(),
                    code: p.code,
                    scope: p.scope,
                    description: p.description.unwrap_or_default(),
                })
                .collect(),
        }))
    }
}
