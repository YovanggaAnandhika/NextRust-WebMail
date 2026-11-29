pub mod crypto;
pub mod dkim;
pub mod dns;
pub mod imap_server;
pub mod mime;
pub mod smtp_inbound;
pub mod smtp_submission;

use crate::config::AppConfig;
use std::sync::Arc;

pub async fn spawn_mail_listeners(config: Arc<AppConfig>) {
    let inbound_addr = config.smtp_inbound_addr.clone();
    let sub_addr = config.smtp_submission_addr.clone();
    let imap_addr = config.imap_addr.clone();
    let host = config.mail_hostname.clone();

    tokio::spawn(smtp_inbound::start_listener(inbound_addr, host.clone()));
    tokio::spawn(smtp_submission::start_listener(sub_addr, host));
    tokio::spawn(imap_server::start_listener(imap_addr));
}
