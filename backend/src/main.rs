mod cli;
mod config;
mod db;
mod error;
mod interceptor;
mod mail;
mod modules;
mod proto;
mod seeders;
mod storage;
mod workers;

use config::AppConfig;
use modules::attachments::handler::AttachmentGrpcHandler;
use modules::attachments::repositories::AttachmentRepository;
use modules::attachments::services::AttachmentService;
use modules::auth::handler::AuthGrpcHandler;
use modules::contacts::handler::ContactGrpcHandler;
use modules::contacts::repositories::ContactRepository;
use modules::contacts::services::ContactService;
use modules::auth::repositories::AuthRepository;
use modules::auth::services::AuthService;
use modules::domains::handler::DomainGrpcHandler;
use modules::domains::repositories::DomainRepository;
use modules::domains::services::DomainService;
use modules::mailboxes::handler::MailboxGrpcHandler;
use modules::mailboxes::repositories::MailboxRepository;
use modules::mailboxes::services::MailboxService;
use modules::messages::handler::MessageGrpcHandler;
use modules::messages::repositories::MessageRepository;
use modules::messages::services::MessageService;
use modules::queue::handler::QueueGrpcHandler;
use modules::queue::repositories::QueueRepository;
use modules::queue::services::QueueService;
use modules::rbac::permissions::handler::PermissionGrpcHandler;
use modules::rbac::permissions::repositories::PermissionRepository;
use modules::rbac::permissions::services::PermissionService;
use modules::rbac::roles::handler::RoleGrpcHandler;
use modules::rbac::roles::repositories::RoleRepository;
use modules::rbac::roles::services::RoleService;
use proto::dkamail::attachments::attachment_service_server::AttachmentServiceServer;
use proto::dkamail::auth::auth_service_server::AuthServiceServer;
use proto::dkamail::contacts::contact_service_server::ContactServiceServer;
use proto::dkamail::domains::domain_service_server::DomainServiceServer;
use proto::dkamail::mailboxes::mailbox_service_server::MailboxServiceServer;
use proto::dkamail::messages::message_service_server::MessageServiceServer;
use proto::dkamail::queue::queue_service_server::QueueServiceServer;
use proto::dkamail::rbac::permissions::permission_service_server::PermissionServiceServer;
use proto::dkamail::rbac::roles::role_service_server::RoleServiceServer;
use std::net::SocketAddr;
use std::sync::Arc;
use tonic::transport::Server;
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::from_default_env().add_directive("info".parse()?))
        .init();

    let config = Arc::new(AppConfig::from_env());
    let pool = db::create_pool(&config.database_url).await?;

    if cli::try_handle_cli(&pool, &config).await? {
        return Ok(());
    }

    workers::spawn_background_workers(pool.clone(), Arc::clone(&config));
    mail::spawn_mail_listeners(Arc::clone(&config), pool.clone()).await;

    let jwt = config.jwt_secret.clone();
    let domain_repo = DomainRepository::new(pool.clone());
    let mailbox_repo = MailboxRepository::new(pool.clone());

    let auth_handler = AuthGrpcHandler::new(
        AuthService::new(AuthRepository::new(pool.clone()), jwt.clone()),
        jwt.clone(),
    );
    let role_handler = RoleGrpcHandler::new(
        RoleService::new(RoleRepository::new(pool.clone())),
        jwt.clone(),
    );
    let perm_handler = PermissionGrpcHandler::new(
        PermissionService::new(PermissionRepository::new(pool.clone())),
        jwt.clone(),
    );
    let domain_handler = DomainGrpcHandler::new(
        DomainService::new(domain_repo.clone(), config.master_encryption_key.clone()),
        jwt.clone(),
    );
    let mailbox_handler = MailboxGrpcHandler::new(
        MailboxService::new(mailbox_repo.clone(), domain_repo),
        jwt.clone(),
    );
    let message_handler = MessageGrpcHandler::new(
        MessageService::new(
            MessageRepository::new(pool.clone()),
            mailbox_repo,
            config.master_encryption_key.clone(),
            config.storage_root.clone(),
        ),
        jwt.clone(),
    );
    let queue_handler = QueueGrpcHandler::new(
        QueueService::new(QueueRepository::new(pool.clone())),
        jwt.clone(),
    );
    let attachment_handler = AttachmentGrpcHandler::new(
        AttachmentService::new(
            AttachmentRepository::new(pool.clone()),
            config.master_encryption_key.clone(),
            config.storage_root.clone(),
        ),
        jwt.clone(),
    );
    let contact_handler = ContactGrpcHandler::new(
        ContactService::new(ContactRepository::new(pool)),
        jwt,
    );

    let addr: SocketAddr = config.grpc_addr.parse()?;
    let reflection = tonic_reflection::server::Builder::configure()
        .register_encoded_file_descriptor_set(proto::FILE_DESCRIPTOR_SET)
        .build_v1()?;

    tracing::info!("DKAMAIL Pure gRPC Server berjalan di {addr}");
    Server::builder()
        .add_service(reflection)
        .add_service(AuthServiceServer::new(auth_handler))
        .add_service(RoleServiceServer::new(role_handler))
        .add_service(PermissionServiceServer::new(perm_handler))
        .add_service(DomainServiceServer::new(domain_handler))
        .add_service(MailboxServiceServer::new(mailbox_handler))
        .add_service(MessageServiceServer::new(message_handler))
        .add_service(QueueServiceServer::new(queue_handler))
        .add_service(AttachmentServiceServer::new(attachment_handler))
        .add_service(ContactServiceServer::new(contact_handler))
        .serve_with_shutdown(addr, shutdown_signal())
        .await?;

    Ok(())
}

async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
    tracing::info!("Menerima sinyal shutdown, menutup server dengan aman...");
}
