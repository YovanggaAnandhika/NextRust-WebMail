use crate::error::AppResult;
use crate::modules::auth::services::hash_password;
use sqlx::PgPool;

pub async fn run_all(pool: &PgPool) -> AppResult<()> {
    seed_permissions(pool).await?;
    seed_roles(pool).await?;
    seed_super_admin(pool).await?;
    Ok(())
}

async fn seed_permissions(pool: &PgPool) -> AppResult<()> {
    let perms = [
        ("*", "application", "Full root access"),
        ("sys.*", "application", "Full platform administration"),
        ("sys.rbac.roles:read", "application", "Read roles"),
        ("sys.rbac.roles:create", "application", "Create roles"),
        ("sys.rbac.roles:assign", "application", "Assign roles to users"),
        ("sys.rbac.permissions:read", "application", "Read permissions"),
        ("sys.domains:read", "application", "Read domains"),
        ("sys.domains:create", "application", "Create domains"),
        ("domain.*", "domain", "Full domain management"),
        ("mailbox.*", "mailbox", "Full mailbox access"),
        ("mailbox.messages:read", "mailbox", "Read mailbox messages"),
        ("mailbox.messages:send", "mailbox", "Send mailbox messages"),
    ];

    for (code, scope, desc) in perms {
        sqlx::query(
            "INSERT INTO permissions (code, scope, description) VALUES ($1, $2, $3) ON CONFLICT (code) DO NOTHING",
        )
        .bind(code)
        .bind(scope)
        .bind(desc)
        .execute(pool)
        .await?;
    }
    Ok(())
}

async fn seed_roles(pool: &PgPool) -> AppResult<()> {
    let roles = [
        ("super_admin", "Super Administrator", "application", true, "*"),
        ("domain_admin", "Domain Administrator", "domain", true, "domain.*"),
        ("mailbox_user", "Mailbox User", "mailbox", true, "mailbox.*"),
    ];

    for (code, name, scope, is_system, perm_code) in roles {
        sqlx::query(
            "INSERT INTO roles (code, name, scope, is_system) VALUES ($1, $2, $3, $4) ON CONFLICT (code) DO NOTHING",
        )
        .bind(code)
        .bind(name)
        .bind(scope)
        .bind(is_system)
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            INSERT INTO role_permissions (role_id, permission_id)
            SELECT r.id, p.id FROM roles r, permissions p
            WHERE r.code = $1 AND p.code = $2
            ON CONFLICT DO NOTHING
            "#,
        )
        .bind(code)
        .bind(perm_code)
        .execute(pool)
        .await?;
    }
    Ok(())
}

async fn seed_super_admin(pool: &PgPool) -> AppResult<()> {
    let hash = hash_password("Admin1234!")?;
    sqlx::query(
        r#"
        INSERT INTO users (email, full_name, password_hash)
        VALUES ('admin@dkamail.local', 'DKAMAIL Super Admin', $1)
        ON CONFLICT (email) DO NOTHING
        "#,
    )
    .bind(hash)
    .execute(pool)
    .await?;

    sqlx::query(
        r#"
        INSERT INTO user_roles (user_id, role_id)
        SELECT u.id, r.id FROM users u, roles r
        WHERE u.email = 'admin@dkamail.local' AND r.code = 'super_admin'
        ON CONFLICT DO NOTHING
        "#,
    )
    .execute(pool)
    .await?;

    Ok(())
}
