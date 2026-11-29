use crate::interceptor::AuthContext;
use crate::modules::auth::services::{AuthService, AuthTokenBundle};
use crate::proto::dkamail::auth::auth_service_server::AuthService as AuthServiceTrait;
use crate::proto::dkamail::auth::{
    AuthResponse, AuthUser, GetProfileRequest, GetProfileResponse, LoginRequest, LogoutRequest,
    LogoutResponse, RefreshTokenRequest, RegisterRequest,
};
use tonic::{Request, Response, Status};

pub struct AuthGrpcHandler {
    service: AuthService,
    jwt_secret: String,
}

impl AuthGrpcHandler {
    pub fn new(service: AuthService, jwt_secret: String) -> Self {
        Self {
            service,
            jwt_secret,
        }
    }
}

#[tonic::async_trait]
impl AuthServiceTrait for AuthGrpcHandler {
    async fn register(
        &self,
        request: Request<RegisterRequest>,
    ) -> Result<Response<AuthResponse>, Status> {
        let req = request.into_inner();
        let bundle = self
            .service
            .register(&req.email, &req.full_name, &req.password)
            .await?;
        Ok(Response::new(to_auth_response(bundle)))
    }

    async fn login(
        &self,
        request: Request<LoginRequest>,
    ) -> Result<Response<AuthResponse>, Status> {
        let req = request.into_inner();
        let ua = (!req.user_agent.is_empty()).then_some(req.user_agent.as_str());
        let ip = (!req.ip_address.is_empty()).then_some(req.ip_address.as_str());
        let bundle = self.service.login(&req.email, &req.password, ua, ip).await?;
        Ok(Response::new(to_auth_response(bundle)))
    }

    async fn refresh_token(
        &self,
        request: Request<RefreshTokenRequest>,
    ) -> Result<Response<AuthResponse>, Status> {
        let req = request.into_inner();
        let bundle = self.service.refresh(&req.refresh_token).await?;
        Ok(Response::new(to_auth_response(bundle)))
    }

    async fn logout(
        &self,
        request: Request<LogoutRequest>,
    ) -> Result<Response<LogoutResponse>, Status> {
        let req = request.into_inner();
        let success = self.service.logout(&req.refresh_token).await?;
        Ok(Response::new(LogoutResponse { success }))
    }

    async fn get_profile(
        &self,
        request: Request<GetProfileRequest>,
    ) -> Result<Response<GetProfileResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        let (user, permissions) = self.service.get_profile(ctx.user_id).await?;
        Ok(Response::new(GetProfileResponse {
            user: Some(AuthUser {
                id: user.id.to_string(),
                email: user.email,
                full_name: user.full_name,
                is_active: user.is_active,
                permissions,
            }),
        }))
    }
}

fn to_auth_response(bundle: AuthTokenBundle) -> AuthResponse {
    AuthResponse {
        access_token: bundle.access_token,
        refresh_token: bundle.refresh_token,
        expires_in: bundle.expires_in,
        user: Some(AuthUser {
            id: bundle.user.id.to_string(),
            email: bundle.user.email,
            full_name: bundle.user.full_name,
            is_active: bundle.user.is_active,
            permissions: bundle.permissions,
        }),
    }
}
