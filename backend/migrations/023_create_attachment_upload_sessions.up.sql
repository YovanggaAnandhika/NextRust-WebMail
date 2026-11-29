CREATE TABLE IF NOT EXISTS attachment_upload_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mailbox_id UUID NOT NULL REFERENCES mailboxes(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(128) NOT NULL,
    total_size_bytes BIGINT NOT NULL,
    total_chunks INTEGER NOT NULL,
    encryption_salt BYTEA NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'init',
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
