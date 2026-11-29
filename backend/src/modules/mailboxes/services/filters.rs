use crate::error::{AppError, AppResult};
use crate::modules::mailboxes::repositories::filters::{FilterRuleRow, NewFilterRule};
use crate::modules::mailboxes::services::MailboxService;
use uuid::Uuid;

pub struct CreateFilterInput<'a> {
    pub user_id: Uuid,
    pub mailbox_id: Uuid,
    pub name: &'a str,
    pub field_name: &'a str,
    pub operator: &'a str,
    pub match_value: &'a str,
    pub action_type: &'a str,
    pub target_value: Option<&'a str>,
}

impl MailboxService {
    pub async fn list_filter_rules(
        &self,
        user_id: Uuid,
        mailbox_id: Uuid,
    ) -> AppResult<Vec<FilterRuleRow>> {
        self.assert_owner(user_id, mailbox_id).await?;
        self.repo.list_filter_rules(mailbox_id).await
    }

    pub async fn create_filter_rule(&self, input: CreateFilterInput<'_>) -> AppResult<FilterRuleRow> {
        self.assert_owner(input.user_id, input.mailbox_id).await?;
        if input.name.trim().is_empty() || input.match_value.trim().is_empty() {
            return Err(AppError::InvalidInput("Nama rule dan kata kunci wajib diisi".into()));
        }
        self.repo
            .create_filter_rule(NewFilterRule {
                mailbox_id: input.mailbox_id,
                name: input.name.trim(),
                field_name: input.field_name,
                operator: input.operator,
                match_value: input.match_value.trim(),
                action_type: input.action_type,
                target_value: input.target_value,
            })
            .await
    }

    pub async fn delete_filter_rule(
        &self,
        user_id: Uuid,
        mailbox_id: Uuid,
        rule_id: Uuid,
    ) -> AppResult<bool> {
        self.assert_owner(user_id, mailbox_id).await?;
        self.repo.delete_filter_rule(mailbox_id, rule_id).await
    }
}
