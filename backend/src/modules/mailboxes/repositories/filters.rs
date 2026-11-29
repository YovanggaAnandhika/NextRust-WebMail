use crate::error::AppResult;
use crate::modules::mailboxes::repositories::MailboxRepository;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct FilterRuleRow {
    pub id: Uuid,
    pub name: String,
    pub field_name: String,
    pub operator: String,
    pub match_value: String,
    pub action_type: String,
    pub target_value: Option<String>,
}

pub struct NewFilterRule<'a> {
    pub mailbox_id: Uuid,
    pub name: &'a str,
    pub field_name: &'a str,
    pub operator: &'a str,
    pub match_value: &'a str,
    pub action_type: &'a str,
    pub target_value: Option<&'a str>,
}

impl MailboxRepository {
    pub async fn list_filter_rules(&self, mailbox_id: Uuid) -> AppResult<Vec<FilterRuleRow>> {
        let rows = sqlx::query_as::<_, FilterRuleRow>(
            r#"
            SELECT r.id, r.name, c.field_name, c.operator, c.match_value, a.action_type, a.target_value
            FROM filter_rules r
            INNER JOIN filter_conditions c ON c.rule_id = r.id
            INNER JOIN filter_actions a ON a.rule_id = r.id
            WHERE r.mailbox_id = $1
            ORDER BY r.priority ASC, r.created_at DESC
            "#,
        )
        .bind(mailbox_id)
        .fetch_all(self.mailboxes.pool())
        .await?;
        Ok(rows)
    }

    pub async fn create_filter_rule(&self, rec: NewFilterRule<'_>) -> AppResult<FilterRuleRow> {
        let rule_id: Uuid = sqlx::query_scalar(
            "INSERT INTO filter_rules (mailbox_id, name) VALUES ($1, $2) RETURNING id",
        )
        .bind(rec.mailbox_id)
        .bind(rec.name)
        .fetch_one(self.mailboxes.pool())
        .await?;

        sqlx::query(
            "INSERT INTO filter_conditions (rule_id, field_name, operator, match_value) VALUES ($1, $2, $3, $4)",
        )
        .bind(rule_id)
        .bind(rec.field_name)
        .bind(rec.operator)
        .bind(rec.match_value)
        .execute(self.mailboxes.pool())
        .await?;

        sqlx::query(
            "INSERT INTO filter_actions (rule_id, action_type, target_value) VALUES ($1, $2, $3)",
        )
        .bind(rule_id)
        .bind(rec.action_type)
        .bind(rec.target_value)
        .execute(self.mailboxes.pool())
        .await?;

        Ok(FilterRuleRow {
            id: rule_id,
            name: rec.name.to_string(),
            field_name: rec.field_name.to_string(),
            operator: rec.operator.to_string(),
            match_value: rec.match_value.to_string(),
            action_type: rec.action_type.to_string(),
            target_value: rec.target_value.map(String::from),
        })
    }

    pub async fn delete_filter_rule(&self, mailbox_id: Uuid, rule_id: Uuid) -> AppResult<bool> {
        let res = sqlx::query("DELETE FROM filter_rules WHERE id = $1 AND mailbox_id = $2")
            .bind(rule_id)
            .bind(mailbox_id)
            .execute(self.mailboxes.pool())
            .await?;
        Ok(res.rows_affected() > 0)
    }
}
