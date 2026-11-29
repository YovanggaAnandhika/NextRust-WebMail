use hickory_resolver::config::{ResolverConfig, ResolverOpts};
use hickory_resolver::TokioAsyncResolver;
use sqlx::PgPool;
use uuid::Uuid;

pub async fn check_spf_record(sender: &str) -> &'static str {
    let Some(domain) = sender.split('@').nth(1) else {
        return "none";
    };
    if domain.is_empty() {
        return "none";
    }
    let resolver = TokioAsyncResolver::tokio(ResolverConfig::cloudflare(), ResolverOpts::default());
    let Ok(txt) = resolver.txt_lookup(domain).await else {
        return "none";
    };
    let has_spf = txt
        .iter()
        .any(|r| r.to_string().to_lowercase().contains("v=spf1"));
    if has_spf {
        "pass"
    } else {
        "none"
    }
}

pub async fn resolve_folder_by_filters(
    pool: &PgPool,
    mailbox_id: Uuid,
    sender: &str,
    subject: &str,
) -> String {
    let rules: Vec<(Uuid, bool)> = sqlx::query_as(
        "SELECT id, match_all FROM filter_rules WHERE mailbox_id = $1 AND is_active = TRUE ORDER BY priority ASC",
    )
    .bind(mailbox_id)
    .fetch_all(pool)
    .await
    .unwrap_or_default();

    for (rule_id, match_all) in rules {
        let conds: Vec<(String, String, String)> = sqlx::query_as(
            "SELECT field_name, operator, match_value FROM filter_conditions WHERE rule_id = $1",
        )
        .bind(rule_id)
        .fetch_all(pool)
        .await
        .unwrap_or_default();

        if conds.is_empty() {
            continue;
        }
        let matches = if match_all {
            conds.iter().all(|(f, op, v)| eval_cond(f, op, v, sender, subject))
        } else {
            conds.iter().any(|(f, op, v)| eval_cond(f, op, v, sender, subject))
        };
        if !matches {
            continue;
        }

        let actions: Vec<(String, Option<String>)> = sqlx::query_as(
            "SELECT action_type, target_value FROM filter_actions WHERE rule_id = $1",
        )
        .bind(rule_id)
        .fetch_all(pool)
        .await
        .unwrap_or_default();

        for (action_type, target) in actions {
            match action_type.as_str() {
                "mark_spam" => return "spam".to_string(),
                "delete" => return "trash".to_string(),
                "archive" => return "archive".to_string(),
                "move_to_folder" => {
                    if let Some(slug) = target {
                        return slug;
                    }
                }
                _ => {}
            }
        }
    }
    "inbox".to_string()
}

fn eval_cond(field: &str, op: &str, val: &str, sender: &str, subject: &str) -> bool {
    let target = match field {
        "from" => sender.to_lowercase(),
        "subject" => subject.to_lowercase(),
        _ => return false,
    };
    let needle = val.to_lowercase();
    match op {
        "contains" => target.contains(&needle),
        "equals" => target == needle,
        "starts_with" => target.starts_with(&needle),
        "ends_with" => target.ends_with(&needle),
        _ => false,
    }
}
