use crate::error::{AppError, AppResult};
use crate::modules::queue::repositories::admin::{AuditLogRow, CertificateRow, ServerStatsRow};
use crate::modules::queue::services::QueueService;

impl QueueService {
    pub async fn get_server_stats(&self) -> AppResult<ServerStatsRow> {
        self.repo.get_server_stats().await
    }

    pub async fn list_certificates(&self) -> AppResult<Vec<CertificateRow>> {
        self.repo.list_certificates().await
    }

    pub async fn save_certificate(
        &self,
        common_name: &str,
        cert_pem: &str,
        key_pem: &str,
    ) -> AppResult<CertificateRow> {
        if common_name.trim().is_empty() || cert_pem.trim().is_empty() || key_pem.trim().is_empty() {
            return Err(AppError::InvalidInput(
                "Common Name, Cert PEM, dan Key PEM wajib diisi".into(),
            ));
        }
        self.repo
            .save_certificate(common_name.trim(), cert_pem.trim(), key_pem.trim())
            .await
    }

    pub async fn list_audit_logs(&self) -> AppResult<Vec<AuditLogRow>> {
        self.repo.list_audit_logs().await
    }
}
