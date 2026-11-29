use crate::interceptor::AuthContext;
use crate::modules::mailboxes::handler::MailboxGrpcHandler;
use crate::modules::mailboxes::services::filters::CreateFilterInput;
use crate::proto::dkamail::mailboxes::{
    ActionStatusResponse, CreateFilterRuleRequest, DeleteFilterRuleRequest, FilterRuleItem,
    ListFilterRulesRequest, ListFilterRulesResponse,
};
use tonic::{Request, Response, Status};
use uuid::Uuid;

impl MailboxGrpcHandler {
    pub async fn handle_list_filters(
        &self,
        request: Request<ListFilterRulesRequest>,
    ) -> Result<Response<ListFilterRulesResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.settings:read")?;
        let mailbox_id = Uuid::parse_str(&request.into_inner().mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;
        let rows = self.service.list_filter_rules(ctx.user_id, mailbox_id).await?;
        Ok(Response::new(ListFilterRulesResponse {
            items: rows
                .into_iter()
                .map(|r| FilterRuleItem {
                    id: r.id.to_string(),
                    name: r.name,
                    field_name: r.field_name,
                    operator: r.operator,
                    match_value: r.match_value,
                    action_type: r.action_type,
                    target_value: r.target_value.unwrap_or_default(),
                })
                .collect(),
        }))
    }

    pub async fn handle_create_filter(
        &self,
        request: Request<CreateFilterRuleRequest>,
    ) -> Result<Response<FilterRuleItem>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.settings:write")?;
        let req = request.into_inner();
        let mailbox_id = Uuid::parse_str(&req.mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;
        let target = (!req.target_value.is_empty()).then_some(req.target_value.as_str());
        let r = self
            .service
            .create_filter_rule(CreateFilterInput {
                user_id: ctx.user_id,
                mailbox_id,
                name: &req.name,
                field_name: &req.field_name,
                operator: &req.operator,
                match_value: &req.match_value,
                action_type: &req.action_type,
                target_value: target,
            })
            .await?;
        Ok(Response::new(FilterRuleItem {
            id: r.id.to_string(),
            name: r.name,
            field_name: r.field_name,
            operator: r.operator,
            match_value: r.match_value,
            action_type: r.action_type,
            target_value: r.target_value.unwrap_or_default(),
        }))
    }

    pub async fn handle_delete_filter(
        &self,
        request: Request<DeleteFilterRuleRequest>,
    ) -> Result<Response<ActionStatusResponse>, Status> {
        let ctx = AuthContext::from_request(&request, &self.jwt_secret)?;
        ctx.require_permission("mailbox.settings:write")?;
        let req = request.into_inner();
        let mailbox_id = Uuid::parse_str(&req.mailbox_id)
            .map_err(|_| Status::invalid_argument("mailbox_id UUID tidak valid"))?;
        let rule_id = Uuid::parse_str(&req.rule_id)
            .map_err(|_| Status::invalid_argument("rule_id UUID tidak valid"))?;
        let success = self.service.delete_filter_rule(ctx.user_id, mailbox_id, rule_id).await?;
        Ok(Response::new(ActionStatusResponse { success }))
    }
}
