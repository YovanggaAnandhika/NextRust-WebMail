pub mod demo;

use crate::error::AppResult;
use crate::modules::auth::repositories::AuthRepository;
use crate::modules::auth::services::hash_password;
use crate::modules::rbac::permissions::repositories::PermissionRepository;
use crate::modules::rbac::roles::models::RoleEntity;
use crate::modules::rbac::roles::repositories::RoleRepository;
use crate::modules::rbac::roles::services::RoleService;
use sqlx::{PgConnection, PgPool};
use uuid::Uuid;

pub async fn run_all(pool: &PgPool) -> AppResult<()> {
    let mut tx = pool.begin().await?;

    seed_permissions(&mut tx).await?;
    let super_admin_role = seed_roles(&mut tx).await?;
    seed_super_admin(&mut tx, super_admin_role.id).await?;

    tx.commit().await?;
    Ok(())
}

pub async fn run_demo(pool: &PgPool, master_key_hex: &str, storage_root: &str) -> AppResult<()> {
    run_all(pool).await?;
    demo::seed_demo_data(pool, master_key_hex, storage_root).await?;
    Ok(())
}

async fn seed_permissions(conn: &mut PgConnection) -> AppResult<()> {
    let perms = [
        ("*", "application", "Full root access"),
        ("sys.*", "application", "Full platform administration"),
        ("sys.rbac.roles:read", "application", "Read roles"),
        ("sys.rbac.roles:create", "application", "Create roles"),
        ("sys.rbac.roles:assign", "application", "Assign roles to users"),
        ("sys.rbac.permissions:read", "application", "Read permissions"),
        ("sys.domains:read", "application", "Read domains"),
        ("sys.domains:create", "application", "Create domains"),
        ("sys.queue:read", "application", "Read outbound queue"),
        ("domain.*", "domain", "Full domain management"),
        ("domain.mailboxes:create", "domain", "Create mailboxes"),
        ("mailbox.*", "mailbox", "Full mailbox access"),
        ("mailbox.messages:read", "mailbox", "Read mailbox messages"),
        ("mailbox.messages:send", "mailbox", "Send mailbox messages"),
        ("mailbox.settings:write", "mailbox", "Manage mailbox settings"),
    ];

    for (code, scope, desc) in perms {
        PermissionRepository::upsert(&mut *conn, code, scope, desc).await?;
    }
    Ok(())
}

async fn seed_roles(conn: &mut PgConnection) -> AppResult<RoleEntity> {
    let super_admin = RoleService::ensure_role_in_tx(
        conn,
        "super_admin",
        "Super Administrator",
        "application",
        true,
        &["*".to_string()],
    )
    .await?;

    RoleService::ensure_role_in_tx(
        conn,
        "domain_admin",
        "Domain Administrator",
        "domain",
        true,
        &["domain.*".to_string()],
    )
    .await?;

    RoleService::ensure_role_in_tx(
        conn,
        "mailbox_user",
        "Mailbox User",
        "mailbox",
        true,
        &["mailbox.*".to_string()],
    )
    .await?;

    Ok(super_admin)
}

async fn seed_super_admin(conn: &mut PgConnection, super_admin_role_id: Uuid) -> AppResult<()> {
    let email = "superadmin@dkaapis.com";
    let user_id = match AuthRepository::find_user_by_email_with(&mut *conn, email).await? {
        Some(existing) => existing.id,
        None => {
            let password_hash = hash_password("superadmin")?;
            let user = AuthRepository::create_user_with(
                &mut *conn,
                email,
                "DKAMAIL Super Admin",
                &password_hash,
            )
            .await?;
            user.id
        }
    };

    RoleRepository::assign_user_role(&mut *conn, user_id, super_admin_role_id).await?;
    Ok(())
}
