use clap::{Parser, Subcommand};

#[derive(Debug, Parser)]
#[command(name = "dkamail-backend", about = "DKAMAIL Pure gRPC & Mail Server")]
pub struct Cli {
    #[command(subcommand)]
    pub command: Option<Commands>,
}

#[derive(Debug, Subcommand)]
pub enum Commands {
    /// Jalankan gRPC server, SMTP/IMAP listeners, dan background workers
    Serve,
    /// Jalankan migrasi database DDL
    Migrate,
    /// Jalankan seeder data awal (roles, permissions, admin)
    Seed,
}
