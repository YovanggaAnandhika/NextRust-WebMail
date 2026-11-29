pub mod outbound_queue;

use crate::config::AppConfig;
use sqlx::PgPool;
use std::sync::Arc;

pub fn spawn_background_workers(pool: PgPool, config: Arc<AppConfig>) {
    tokio::spawn(outbound_queue::run_loop(pool, config));
    tracing::info!("Background workers berjalan (outbound_queue)");
}
