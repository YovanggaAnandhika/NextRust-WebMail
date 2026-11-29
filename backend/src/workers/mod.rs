use sqlx::PgPool;

/// Background workers (outbound_queue, imap_idle, cert_renewal, s3_sync, trash_cleanup).
pub fn spawn_background_workers(_pool: PgPool) {
    tracing::info!("Background workers siap dijalankan");
}
