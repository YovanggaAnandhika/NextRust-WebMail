CREATE TABLE IF NOT EXISTS mailbox_quotas (
    mailbox_id UUID PRIMARY KEY REFERENCES mailboxes(id) ON DELETE CASCADE,
    storage_limit_bytes BIGINT NOT NULL DEFAULT 5368709120,
    storage_used_bytes BIGINT NOT NULL DEFAULT 0,
    daily_send_limit INTEGER NOT NULL DEFAULT 500,
    daily_sent_count INTEGER NOT NULL DEFAULT 0,
    reset_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '1 day'
);
