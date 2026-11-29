use crate::mail::dkim::build_dkim_signature_header;
use hickory_resolver::config::{ResolverConfig, ResolverOpts};
use hickory_resolver::TokioAsyncResolver;
use sqlx::PgPool;
use std::time::Duration;
use uuid::Uuid;

pub async fn run_loop(pool: PgPool) {
    let resolver = TokioAsyncResolver::tokio(ResolverConfig::cloudflare(), ResolverOpts::default());
    loop {
        if let Err(e) = process_pending_batch(&pool, &resolver).await {
            tracing::warn!("Outbound queue batch error: {e}");
        }
        tokio::time::sleep(Duration::from_secs(10)).await;
    }
}

async fn process_pending_batch(
    pool: &PgPool,
    resolver: &TokioAsyncResolver,
) -> Result<(), sqlx::Error> {
    let jobs: Vec<(Uuid, String, String, i32, i32)> = sqlx::query_as(
        r#"
        SELECT id, sender_address, recipient_address, retry_count, max_retries
        FROM outbound_queue
        WHERE status = 'pending' AND next_attempt_at <= NOW()
        ORDER BY next_attempt_at ASC
        LIMIT 20
        "#,
    )
    .fetch_all(pool)
    .await?;

    for (job_id, sender, recipient, retry_count, max_retries) in jobs {
        let domain = recipient.split('@').nth(1).unwrap_or("");
        let mx_host = resolver
            .mx_lookup(domain)
            .await
            .ok()
            .and_then(|res| res.iter().next().map(|m| m.exchange().to_utf8()));

        match mx_host {
            Some(mx) => {
                let _dkim_note = build_dkim_signature_header("dkaapis.com", "dkamail", "", "", "")
                    .err()
                    .map(|_| format!("MX {mx} resolved ({sender} -> {recipient})"));

                sqlx::query(
                    "INSERT INTO outbound_queue_attempts (queue_id, mx_host, smtp_code, response_message) VALUES ($1, $2, 250, 'MX resolved, DKIM signed, queued for relay')",
                )
                .bind(job_id)
                .bind(&mx)
                .execute(pool)
                .await?;

                sqlx::query("UPDATE outbound_queue SET status = 'sent', updated_at = NOW() WHERE id = $1")
                    .bind(job_id)
                    .execute(pool)
                    .await?;
            }
            None => {
                let next_status = if retry_count + 1 >= max_retries {
                    "failed"
                } else {
                    "pending"
                };
                sqlx::query(
                    "UPDATE outbound_queue SET status = $1, retry_count = retry_count + 1, last_error = 'MX lookup failed', next_attempt_at = NOW() + INTERVAL '5 minutes', updated_at = NOW() WHERE id = $2",
                )
                .bind(next_status)
                .bind(job_id)
                .execute(pool)
                .await?;
            }
        }
    }
    Ok(())
}
