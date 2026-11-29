CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(128) NOT NULL UNIQUE,
    scope VARCHAR(32) NOT NULL CHECK (scope IN ('application', 'domain', 'mailbox')),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
