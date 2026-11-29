CREATE TABLE IF NOT EXISTS filter_conditions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id UUID NOT NULL REFERENCES filter_rules(id) ON DELETE CASCADE,
    field_name VARCHAR(64) NOT NULL,
    operator VARCHAR(32) NOT NULL,
    match_value TEXT NOT NULL
);
