pub mod outbound_queue;

use sqlx::PgPool;

pub fn spawn_background_workers(pool: PgPool) {
    tokio::spawn(outbound_queue::run_loop(pool));
    tracing::info!("Background workers berjalan (outbound_queue)");
}
