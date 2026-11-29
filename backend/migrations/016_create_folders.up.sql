CREATE TABLE IF NOT EXISTS folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mailbox_id UUID NOT NULL REFERENCES mailboxes(id) ON DELETE CASCADE,
    name VARCHAR(128) NOT NULL,
    slug VARCHAR(128) NOT NULL,
    system_role VARCHAR(32) CHECK (system_role IN ('inbox', 'sent', 'drafts', 'spam', 'trash', 'archive')),
    uid_validity BIGINT NOT NULL DEFAULT 1,
    uid_next BIGINT NOT NULL DEFAULT 1,
    color VARCHAR(32),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (mailbox_id, slug)
);
