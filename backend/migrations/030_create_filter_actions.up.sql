CREATE TABLE IF NOT EXISTS filter_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id UUID NOT NULL REFERENCES filter_rules(id) ON DELETE CASCADE,
    action_type VARCHAR(32) NOT NULL,
    target_value TEXT NOT NULL
);
