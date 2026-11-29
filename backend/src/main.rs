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

use clap::Parser;
use cli::{Cli, Commands};
use config::AppConfig;
use std::net::SocketAddr;
use std::sync::Arc;
use tonic::transport::Server;
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::from_default_env().add_directive("info".parse()?))
        .init();

    let cli = Cli::parse();
    let config = Arc::new(AppConfig::from_env());

    match cli.command.unwrap_or(Commands::Serve) {
        Commands::Migrate => {
            let pool = db::create_pool(&config.database_url).await?;
            db::migrator::run_migrations(&pool).await?;
            tracing::info!("Migrasi database selesai.");
        }
        Commands::Seed => {
            let pool = db::create_pool(&config.database_url).await?;
            seeders::run_all(&pool).await?;
            tracing::info!("Seeder database selesai.");
        }
        Commands::Serve => {
            let pool = db::create_pool(&config.database_url).await?;
            db::migrator::run_migrations(&pool).await?;

            workers::spawn_background_workers(pool.clone());
            mail::spawn_mail_listeners(Arc::clone(&config)).await;

            let addr: SocketAddr = config.grpc_addr.parse()?;
            let reflection = tonic_reflection::server::Builder::configure()
                .register_encoded_file_descriptor_set(proto::FILE_DESCRIPTOR_SET)
                .build_v1()?;

            tracing::info!("DKAMAIL Pure gRPC Server berjalan di {addr}");
            Server::builder()
                .add_service(reflection)
                .serve_with_shutdown(addr, shutdown_signal())
                .await?;
        }
    }

    Ok(())
}

async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
    tracing::info!("Menerima sinyal shutdown, menutup server dengan aman...");
}
