CREATE TABLE IF NOT EXISTS message_recipients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    recipient_type VARCHAR(16) NOT NULL CHECK (recipient_type IN ('from', 'to', 'cc', 'bcc', 'reply_to')),
    display_name VARCHAR(255),
    email_address VARCHAR(320) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_message_recipients_message_id ON message_recipients(message_id);
