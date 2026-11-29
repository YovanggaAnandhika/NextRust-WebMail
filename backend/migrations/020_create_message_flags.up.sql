CREATE TABLE IF NOT EXISTS message_flags (
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    flag_name VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (message_id, flag_name)
);
