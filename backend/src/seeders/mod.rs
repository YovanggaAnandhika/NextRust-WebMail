use crate::error::AppResult;
use sqlx::PgPool;

pub async fn run_all(_pool: &PgPool) -> AppResult<()> {
    tracing::info!("Seeder placeholder ready (roles, permissions, admin akan ditambahkan di Fase 2)");
    Ok(())
}
