use crate::error::{AppError, AppResult};
use jsonwebtoken::{decode, DecodingKey, Validation};
use serde::{Deserialize, Serialize};
use tonic::Request;
use uuid::Uuid;

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JwtClaims {
    pub sub: Uuid,
    pub email: String,
    pub permissions: Vec<String>,
    pub exp: usize,
}

#[allow(dead_code)]
#[derive(Debug, Clone)]
pub struct AuthContext {
    pub user_id: Uuid,
    pub email: String,
    pub permissions: Vec<String>,
}

#[allow(dead_code)]
impl AuthContext {
    pub fn from_request<T>(req: &Request<T>, jwt_secret: &str) -> AppResult<Self> {
        let auth_header = req
            .metadata()
            .get("authorization")
            .and_then(|v| v.to_str().ok())
            .ok_or_else(|| AppError::Unauthorized("Token authorization tidak ditemukan".into()))?;

        let token = auth_header
            .strip_prefix("Bearer ")
            .ok_or_else(|| AppError::Unauthorized("Format Bearer token tidak valid".into()))?;

        let data = decode::<JwtClaims>(
            token,
            &DecodingKey::from_secret(jwt_secret.as_bytes()),
            &Validation::default(),
        )
        .map_err(|_| AppError::Unauthorized("Token tidak valid atau kadaluarsa".into()))?;

        Ok(Self {
            user_id: data.claims.sub,
            email: data.claims.email,
            permissions: data.claims.permissions,
        })
    }

    /// Evaluasi wildcard permission pattern (*, sys.*, domain.*, mailbox.*, dst.).
    pub fn require_permission(&self, required: &str) -> AppResult<()> {
        if has_wildcard_permission(&self.permissions, required) {
            return Ok(());
        }
        Err(AppError::Forbidden(format!(
            "Izin ditolak: memerlukan '{required}'"
        )))
    }
}

#[allow(dead_code)]
pub fn has_wildcard_permission(granted: &[String], required: &str) -> bool {
    granted.iter().any(|pattern| match_pattern(pattern, required))
}

fn match_pattern(pattern: &str, required: &str) -> bool {
    if pattern == "*" || pattern == required {
        return true;
    }
    if let Some(prefix) = pattern.strip_suffix(".*") {
        return required == prefix || required.starts_with(&format!("{prefix}."));
    }
    false
}
