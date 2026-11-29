use crate::db::orm::{BaseRepository, PageQuery};
use crate::error::AppResult;
use crate::modules::rbac::roles::models::RoleEntity;
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct RoleRepository {
    repo: BaseRepository<RoleEntity>,
}

impl RoleRepository {
    pub fn new(pool: PgPool) -> Self {
        Self {
            repo: BaseRepository::new(pool),
        }
    }

    pub async fn list(
        &self,
        scope: Option<&str>,
        page: PageQuery,
    ) -> AppResult<(Vec<RoleEntity>, i64)> {
        let mut count_qb = self.repo.query_builder("SELECT COUNT(*) FROM roles");
        if let Some(s) = scope {
            count_qb.push(" WHERE scope = ").push_bind(s);
        }
        let total: i64 = count_qb
            .build_query_scalar()
            .fetch_one(self.repo.pool())
            .await?;

        let mut qb = self.repo.query_builder("SELECT * FROM roles");
        if let Some(s) = scope {
            qb.push(" WHERE scope = ").push_bind(s);
        }
        qb.push(" ORDER BY created_at ASC LIMIT ")
            .push_bind(page.limit())
            .push(" OFFSET ")
            .push_bind(page.offset());

        let items = qb
            .build_query_as::<RoleEntity>()
            .fetch_all(self.repo.pool())
            .await?;
        Ok((items, total))
    }

    pub async fn list_role_permissions(&self, role_id: Uuid) -> AppResult<Vec<String>> {
        let sql = r#"
            SELECT p.code FROM permissions p
            INNER JOIN role_permissions rp ON rp.permission_id = p.id
            WHERE rp.role_id = $1
            ORDER BY p.code ASC
        "#;
        let codes = sqlx::query_scalar(sql)
            .bind(role_id)
            .fetch_all(self.repo.pool())
            .await?;
        Ok(codes)
    }

    pub async fn find_by_code(&self, code: &str) -> AppResult<Option<RoleEntity>> {
        let mut qb = self
            .repo
            .query_builder("SELECT * FROM roles WHERE code = ");
        qb.push_bind(code).push(" LIMIT 1");
        let row = qb
            .build_query_as::<RoleEntity>()
            .fetch_optional(self.repo.pool())
            .await?;
        Ok(row)
    }

    pub async fn create_role(
        &self,
        code: &str,
        name: &str,
        scope: &str,
        description: Option<&str>,
        is_system: bool,
    ) -> AppResult<RoleEntity> {
        let mut qb = self.repo.query_builder(
            "INSERT INTO roles (code, name, scope, description, is_system) VALUES (",
        );
        qb.push_bind(code)
            .push(", ")
            .push_bind(name)
            .push(", ")
            .push_bind(scope)
            .push(", ")
            .push_bind(description)
            .push(", ")
            .push_bind(is_system)
            .push(") RETURNING *");
        let role = qb
            .build_query_as::<RoleEntity>()
            .fetch_one(self.repo.pool())
            .await?;
        Ok(role)
    }

    pub async fn sync_role_permissions(
        &self,
        role_id: Uuid,
        permission_codes: &[String],
    ) -> AppResult<()> {
        let sql = r#"
            INSERT INTO role_permissions (role_id, permission_id)
            SELECT $1, id FROM permissions WHERE code = ANY($2)
            ON CONFLICT DO NOTHING
        "#;
        sqlx::query(sql)
            .bind(role_id)
            .bind(permission_codes)
            .execute(self.repo.pool())
            .await?;
        Ok(())
    }

    pub async fn assign_user_role(&self, user_id: Uuid, role_id: Uuid) -> AppResult<()> {
        let sql = "INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING";
        sqlx::query(sql)
            .bind(user_id)
            .bind(role_id)
            .execute(self.repo.pool())
            .await?;
        Ok(())
    }
}
