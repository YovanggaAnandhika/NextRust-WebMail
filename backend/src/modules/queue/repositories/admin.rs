use crate::error::AppResult;
use crate::modules::queue::repositories::QueueRepository;
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct ServerStatsRow {
    pub total_domains: i64,
    pub total_mailboxes: i64,
    pub total_messages: i64,
    pub pending_queue: i64,
    pub sent_queue: i64,
    pub failed_queue: i64,
}

#[derive(Debug, Clone, FromRow)]
pub struct CertificateRow {
    pub id: Uuid,
    pub common_name: String,
    pub is_active: bool,
    pub expires_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, FromRow)]
pub struct AuditLogRow {
    pub id: Uuid,
    pub action: String,
    pub resource_type: String,
    pub ip_address: Option<String>,
    pub created_at: DateTime<Utc>,
}

impl QueueRepository {
    pub async fn get_server_stats(&self) -> AppResult<ServerStatsRow> {
        let row = sqlx::query_as::<_, ServerStatsRow>(
            r#"
            SELECT
              (SELECT COUNT(*) FROM domains) AS total_domains,
              (SELECT COUNT(*) FROM mailboxes) AS total_mailboxes,
              (SELECT COUNT(*) FROM messages) AS total_messages,
              (SELECT COUNT(*) FROM outbound_queue WHERE status = 'pending') AS pending_queue,
              (SELECT COUNT(*) FROM outbound_queue WHERE status = 'sent') AS sent_queue,
              (SELECT COUNT(*) FROM outbound_queue WHERE status = 'failed') AS failed_queue
            "#,
        )
        .fetch_one(self.repo.pool())
        .await?;
        Ok(row)
    }

    pub async fn list_certificates(&self) -> AppResult<Vec<CertificateRow>> {
        let rows = sqlx::query_as::<_, CertificateRow>(
            "SELECT id, common_name, is_active, expires_at FROM security_certificates ORDER BY created_at DESC",
        )
        .fetch_all(self.repo.pool())
        .await?;
        Ok(rows)
    }

    pub async fn save_certificate(
        &self,
        common_name: &str,
        cert_pem: &str,
        key_pem: &str,
    ) -> AppResult<CertificateRow> {
        sqlx::query("UPDATE security_certificates SET is_active = FALSE")
            .execute(self.repo.pool())
            .await?;
        let row = sqlx::query_as::<_, CertificateRow>(
            "INSERT INTO security_certificates (common_name, cert_pem, key_pem, is_active) VALUES ($1, $2, $3, TRUE) RETURNING id, common_name, is_active, expires_at",
        )
        .bind(common_name)
        .bind(cert_pem)
        .bind(key_pem)
        .fetch_one(self.repo.pool())
        .await?;
        Ok(row)
    }

    pub async fn list_audit_logs(&self) -> AppResult<Vec<AuditLogRow>> {
        let rows = sqlx::query_as::<_, AuditLogRow>(
            "SELECT id, action, resource_type, ip_address::TEXT AS ip_address, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 50",
        )
        .fetch_all(self.repo.pool())
        .await?;
        Ok(rows)
    }
}
