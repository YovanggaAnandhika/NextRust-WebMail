use crate::error::AppResult;
use crate::modules::auth::repositories::AuthRepository;
use crate::modules::auth::services::AuthService;
use crate::modules::rbac::permissions::repositories::PermissionRepository;
use crate::modules::rbac::roles::repositories::RoleRepository;
use crate::modules::rbac::roles::services::RoleService;
use sqlx::PgPool;

pub async fn run_all(pool: &PgPool, jwt_secret: &str) -> AppResult<()> {
    let perm_repo = PermissionRepository::new(pool.clone());
    let role_service = RoleService::new(RoleRepository::new(pool.clone()));
    let auth_repo = AuthRepository::new(pool.clone());
    let auth_service = AuthService::new(auth_repo.clone(), jwt_secret.to_string());

    seed_permissions(&perm_repo).await?;
    let super_admin_role = seed_roles(&role_service).await?;
    seed_super_admin(&auth_repo, &auth_service, &role_service, super_admin_role.id).await?;
    Ok(())
}

async fn seed_permissions(perm_repo: &PermissionRepository) -> AppResult<()> {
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
        perm_repo.upsert(code, scope, desc).await?;
    }
    Ok(())
}

async fn seed_roles(
    role_service: &RoleService,
) -> AppResult<crate::modules::rbac::roles::models::RoleEntity> {
    let super_admin = role_service
        .ensure_role(
            "super_admin",
            "Super Administrator",
            "application",
            true,
            &["*".to_string()],
        )
        .await?;

    role_service
        .ensure_role(
            "domain_admin",
            "Domain Administrator",
            "domain",
            true,
            &["domain.*".to_string()],
        )
        .await?;

    role_service
        .ensure_role(
            "mailbox_user",
            "Mailbox User",
            "mailbox",
            true,
            &["mailbox.*".to_string()],
        )
        .await?;

    Ok(super_admin)
}

async fn seed_super_admin(
    auth_repo: &AuthRepository,
    auth_service: &AuthService,
    role_service: &RoleService,
    super_admin_role_id: uuid::Uuid,
) -> AppResult<()> {
    let email = "superadmin@dkaapis.com";
    let user_id = match auth_repo.find_user_by_email(email).await? {
        Some(existing) => existing.id,
        None => {
            let bundle = auth_service
                .register(email, "DKAMAIL Super Admin", "superadmin")
                .await?;
            bundle.user.id
        }
    };

    role_service
        .assign_user_role(user_id, super_admin_role_id)
        .await?;
    Ok(())
}
