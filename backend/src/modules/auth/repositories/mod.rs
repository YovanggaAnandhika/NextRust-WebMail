use crate::db::orm::BaseRepository;
use crate::error::AppResult;
use crate::modules::auth::models::{UserEntity, UserSessionEntity};
use chrono::{DateTime, Utc};
use sqlx::{PgExecutor, PgPool};
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct AuthRepository {
    users: BaseRepository<UserEntity>,
    sessions: BaseRepository<UserSessionEntity>,
}

impl AuthRepository {
    pub fn new(pool: PgPool) -> Self {
        Self {
            users: BaseRepository::new(pool.clone()),
            sessions: BaseRepository::new(pool),
        }
    }

    pub async fn find_user_by_id(&self, id: Uuid) -> AppResult<Option<UserEntity>> {
        self.users.find_by_id(id).await
    }

    pub async fn find_user_by_email_with<'e, E: PgExecutor<'e>>(
        executor: E,
        email: &str,
    ) -> AppResult<Option<UserEntity>> {
        let row = sqlx::query_as::<_, UserEntity>(
            "SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1",
        )
        .bind(email)
        .fetch_optional(executor)
        .await?;
        Ok(row)
    }

    pub async fn find_user_by_email(&self, email: &str) -> AppResult<Option<UserEntity>> {
        Self::find_user_by_email_with(self.users.pool(), email).await
    }

    pub async fn create_user_with<'e, E: PgExecutor<'e>>(
        executor: E,
        email: &str,
        full_name: &str,
        password_hash: &str,
    ) -> AppResult<UserEntity> {
        let user = sqlx::query_as::<_, UserEntity>(
            "INSERT INTO users (email, full_name, password_hash) VALUES ($1, $2, $3) RETURNING *",
        )
        .bind(email)
        .bind(full_name)
        .bind(password_hash)
        .fetch_one(executor)
        .await?;
        Ok(user)
    }

    pub async fn create_user(
        &self,
        email: &str,
        full_name: &str,
        password_hash: &str,
    ) -> AppResult<UserEntity> {
        Self::create_user_with(self.users.pool(), email, full_name, password_hash).await
    }

    pub async fn list_user_permissions(&self, user_id: Uuid) -> AppResult<Vec<String>> {
        let sql = r#"
            SELECT DISTINCT p.code
            FROM permissions p
            INNER JOIN role_permissions rp ON rp.permission_id = p.id
            INNER JOIN user_roles ur ON ur.role_id = rp.role_id
            WHERE ur.user_id = $1
            ORDER BY p.code ASC
        "#;
        let perms: Vec<String> = sqlx::query_scalar(sql)
            .bind(user_id)
            .fetch_all(self.users.pool())
            .await?;
        Ok(perms)
    }

    pub async fn assign_default_mailbox_role(&self, user_id: Uuid) -> AppResult<()> {
        let sql = r#"
            INSERT INTO user_roles (user_id, role_id)
            SELECT $1, id FROM roles WHERE code = 'mailbox_user'
            ON CONFLICT DO NOTHING
        "#;
        sqlx::query(sql)
            .bind(user_id)
            .execute(self.users.pool())
            .await?;
        Ok(())
    }

    pub async fn create_session(
        &self,
        user_id: Uuid,
        refresh_hash: &str,
        user_agent: Option<&str>,
        ip_address: Option<&str>,
        expires_at: DateTime<Utc>,
    ) -> AppResult<UserSessionEntity> {
        let mut qb = self.sessions.query_builder(
            "INSERT INTO user_sessions (user_id, refresh_token_hash, user_agent, ip_address, expires_at) VALUES (",
        );
        qb.push_bind(user_id)
            .push(", ")
            .push_bind(refresh_hash)
            .push(", ")
            .push_bind(user_agent)
            .push(", ")
            .push_bind(ip_address)
            .push(", ")
            .push_bind(expires_at)
            .push(") RETURNING *");

        let session = qb
            .build_query_as::<UserSessionEntity>()
            .fetch_one(self.sessions.pool())
            .await?;
        Ok(session)
    }

    pub async fn find_active_session(
        &self,
        refresh_hash: &str,
    ) -> AppResult<Option<UserSessionEntity>> {
        let mut qb = self.sessions.query_builder(
            "SELECT * FROM user_sessions WHERE refresh_token_hash = ",
        );
        qb.push_bind(refresh_hash)
            .push(" AND revoked_at IS NULL AND expires_at > NOW() LIMIT 1");
        let row = qb
            .build_query_as::<UserSessionEntity>()
            .fetch_optional(self.sessions.pool())
            .await?;
        Ok(row)
    }

    pub async fn revoke_session(&self, refresh_hash: &str) -> AppResult<bool> {
        let sql = "UPDATE user_sessions SET revoked_at = NOW() WHERE refresh_token_hash = $1 AND revoked_at IS NULL";
        let res = sqlx::query(sql)
            .bind(refresh_hash)
            .execute(self.sessions.pool())
            .await?;
        Ok(res.rows_affected() > 0)
    }
}
