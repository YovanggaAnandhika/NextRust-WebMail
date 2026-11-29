pub mod crypto;
pub mod dkim;
pub mod dns;
pub mod imap_server;
pub mod mime;
pub mod smtp_inbound;
pub mod smtp_submission;
pub mod tls;

use crate::config::AppConfig;
use sqlx::PgPool;
use std::sync::Arc;

pub async fn spawn_mail_listeners(config: Arc<AppConfig>, pool: PgPool) {
    let inbound_addr = config.smtp_inbound_addr.clone();
    let sub_addr = config.smtp_submission_addr.clone();
    let smtps_addr = config.smtps_addr.clone();
    let imap_addr = config.imap_addr.clone();
    let imaps_addr = config.imaps_addr.clone();

    tracing::info!(
        "Mail listeners aktif (SMTP: {inbound_addr}, Sub: {sub_addr}, SMTPS: {smtps_addr}, IMAP: {imap_addr}, IMAPS: {imaps_addr}, ClamAV: {})",
        config.clamav_addr
    );

    tokio::spawn(smtp_inbound::start_listener(
        inbound_addr,
        Arc::clone(&config),
        pool.clone(),
    ));
    tokio::spawn(smtp_submission::start_listener(
        sub_addr,
        Arc::clone(&config),
        pool.clone(),
    ));
    tokio::spawn(smtp_submission::start_smtps_listener(
        smtps_addr,
        Arc::clone(&config),
        pool.clone(),
    ));
    tokio::spawn(imap_server::start_listener(
        imap_addr,
        Arc::clone(&config),
        pool.clone(),
    ));
    tokio::spawn(imap_server::start_imaps_listener(
        imaps_addr,
        Arc::clone(&config),
        pool,
    ));
}
