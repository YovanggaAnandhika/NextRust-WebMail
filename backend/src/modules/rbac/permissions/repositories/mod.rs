use crate::db::orm::BaseRepository;
use crate::error::AppResult;
use crate::modules::rbac::permissions::models::PermissionEntity;
use sqlx::{PgExecutor, PgPool};

#[derive(Debug, Clone)]
pub struct PermissionRepository {
    repo: BaseRepository<PermissionEntity>,
}

impl PermissionRepository {
    pub fn new(pool: PgPool) -> Self {
        Self {
            repo: BaseRepository::new(pool),
        }
    }

    pub async fn list(&self, scope: Option<&str>) -> AppResult<Vec<PermissionEntity>> {
        let mut qb = self.repo.query_builder("SELECT * FROM permissions");
        if let Some(s) = scope {
            qb.push(" WHERE scope = ").push_bind(s);
        }
        qb.push(" ORDER BY code ASC");
        let items = qb
            .build_query_as::<PermissionEntity>()
            .fetch_all(self.repo.pool())
            .await?;
        Ok(items)
    }

    pub async fn upsert<'e, E: PgExecutor<'e>>(
        executor: E,
        code: &str,
        scope: &str,
        description: &str,
    ) -> AppResult<()> {
        sqlx::query(
            r#"
            INSERT INTO permissions (code, scope, description)
            VALUES ($1, $2, $3)
            ON CONFLICT (code) DO UPDATE
            SET scope = EXCLUDED.scope, description = EXCLUDED.description
            "#,
        )
        .bind(code)
        .bind(scope)
        .bind(description)
        .execute(executor)
        .await?;
        Ok(())
    }
}
