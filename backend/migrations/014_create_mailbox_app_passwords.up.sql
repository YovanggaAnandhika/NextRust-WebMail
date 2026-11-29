CREATE TABLE IF NOT EXISTS mailbox_app_passwords (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mailbox_id UUID NOT NULL REFERENCES mailboxes(id) ON DELETE CASCADE,
    label VARCHAR(128) NOT NULL,
    password_hash TEXT NOT NULL,
    last_used_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mailbox_app_passwords_mailbox_id ON mailbox_app_passwords(mailbox_id);
