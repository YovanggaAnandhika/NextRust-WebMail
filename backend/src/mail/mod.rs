use crate::config::AppConfig;
use std::sync::Arc;

/// Mail protocol listeners (SMTP 25/465/587, IMAP 143/993) akan diinisialisasi di Fase 3 & 4.
pub async fn spawn_mail_listeners(config: Arc<AppConfig>) {
    tracing::info!(
        "Mail listeners siap dikonfigurasi (SMTP: {}, Submission: {}, IMAPS: {})",
        config.smtp_inbound_addr,
        config.smtp_submission_addr,
        config.imaps_addr
    );
}
