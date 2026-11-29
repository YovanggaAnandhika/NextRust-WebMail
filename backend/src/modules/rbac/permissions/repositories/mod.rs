use crate::db::orm::BaseRepository;
use crate::error::AppResult;
use crate::modules::rbac::permissions::models::PermissionEntity;
use sqlx::PgPool;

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

    pub async fn upsert(&self, code: &str, scope: &str, description: &str) -> AppResult<()> {
        let mut qb = self.repo.query_builder(
            "INSERT INTO permissions (code, scope, description) VALUES (",
        );
        qb.push_bind(code)
            .push(", ")
            .push_bind(scope)
            .push(", ")
            .push_bind(description)
            .push(") ON CONFLICT (code) DO NOTHING");
        qb.build().execute(self.repo.pool()).await?;
        Ok(())
    }
}
