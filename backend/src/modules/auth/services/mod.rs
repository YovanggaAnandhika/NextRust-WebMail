use crate::error::{AppError, AppResult};
use crate::interceptor::JwtClaims;
use crate::modules::auth::models::UserEntity;
use crate::modules::auth::repositories::AuthRepository;
use argon2::password_hash::SaltString;
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier};
use chrono::{Duration, Utc};
use jsonwebtoken::{encode, EncodingKey, Header};
use rand::rngs::OsRng;
use rand::RngCore;
use sha2::{Digest, Sha256};
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct AuthTokenBundle {
    pub access_token: String,
    pub refresh_token: String,
    pub expires_in: i64,
    pub user: UserEntity,
    pub permissions: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct AuthService {
    repo: AuthRepository,
    jwt_secret: String,
}

impl AuthService {
    pub fn new(repo: AuthRepository, jwt_secret: String) -> Self {
        Self { repo, jwt_secret }
    }

    pub async fn register(
        &self,
        email: &str,
        full_name: &str,
        password: &str,
    ) -> AppResult<AuthTokenBundle> {
        if email.trim().is_empty() || password.len() < 8 {
            return Err(AppError::InvalidInput(
                "Email wajib diisi dan password minimal 8 karakter".into(),
            ));
        }

        if self.repo.find_user_by_email(email).await?.is_some() {
            return Err(AppError::Conflict("Email sudah terdaftar".into()));
        }

        let password_hash = hash_password(password)?;
        let user = self
            .repo
            .create_user(email.trim(), full_name.trim(), &password_hash)
            .await?;
        self.repo.assign_default_mailbox_role(user.id).await?;

        self.issue_tokens(user, None, None).await
    }

    pub async fn login(
        &self,
        email: &str,
        password: &str,
        user_agent: Option<&str>,
        ip_address: Option<&str>,
    ) -> AppResult<AuthTokenBundle> {
        let user = self
            .repo
            .find_user_by_email(email)
            .await?
            .ok_or_else(|| AppError::Unauthorized("Email atau password salah".into()))?;

        if !user.is_active {
            return Err(AppError::Forbidden("Akun dinonaktifkan".into()));
        }

        verify_password(password, &user.password_hash)?;
        self.issue_tokens(user, user_agent, ip_address).await
    }

    pub async fn refresh(&self, refresh_token: &str) -> AppResult<AuthTokenBundle> {
        let hash = sha256_hex(refresh_token);
        let session = self
            .repo
            .find_active_session(&hash)
            .await?
            .ok_or_else(|| AppError::Unauthorized("Refresh token tidak valid".into()))?;

        self.repo.revoke_session(&hash).await?;

        let user = self
            .repo
            .find_user_by_id(session.user_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Pengguna tidak ditemukan".into()))?;

        self.issue_tokens(
            user,
            session.user_agent.as_deref(),
            session.ip_address.as_deref(),
        )
        .await
    }

    pub async fn logout(&self, refresh_token: &str) -> AppResult<bool> {
        let hash = sha256_hex(refresh_token);
        self.repo.revoke_session(&hash).await
    }

    pub async fn get_profile(&self, user_id: Uuid) -> AppResult<(UserEntity, Vec<String>)> {
        let user = self
            .repo
            .find_user_by_id(user_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Pengguna tidak ditemukan".into()))?;
        let permissions = self.repo.list_user_permissions(user.id).await?;
        Ok((user, permissions))
    }

    async fn issue_tokens(
        &self,
        user: UserEntity,
        user_agent: Option<&str>,
        ip_address: Option<&str>,
    ) -> AppResult<AuthTokenBundle> {
        let permissions = self.repo.list_user_permissions(user.id).await?;
        let expires_in = 3600_i64;
        let exp = (Utc::now() + Duration::seconds(expires_in)).timestamp() as usize;

        let claims = JwtClaims {
            sub: user.id,
            email: user.email.clone(),
            permissions: permissions.clone(),
            exp,
        };

        let access_token = encode(
            &Header::default(),
            &claims,
            &EncodingKey::from_secret(self.jwt_secret.as_bytes()),
        )
        .map_err(|e| AppError::Internal(format!("Gagal membuat JWT: {e}")))?;

        let refresh_token = generate_random_token();
        let refresh_hash = sha256_hex(&refresh_token);
        let refresh_exp = Utc::now() + Duration::days(30);

        self.repo
            .create_session(user.id, &refresh_hash, user_agent, ip_address, refresh_exp)
            .await?;

        Ok(AuthTokenBundle {
            access_token,
            refresh_token,
            expires_in,
            user,
            permissions,
        })
    }
}

pub fn hash_password(password: &str) -> AppResult<String> {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .map(|h| h.to_string())
        .map_err(|e| AppError::Internal(format!("Gagal hash password: {e}")))
}

fn verify_password(password: &str, hash: &str) -> AppResult<()> {
    let parsed = PasswordHash::new(hash)
        .map_err(|_| AppError::Internal("Format hash password tidak valid".into()))?;
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .map_err(|_| AppError::Unauthorized("Email atau password salah".into()))
}

fn generate_random_token() -> String {
    let mut bytes = [0u8; 32];
    OsRng.fill_bytes(&mut bytes);
    hex::encode(bytes)
}

fn sha256_hex(input: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    hex::encode(hasher.finalize())
}
