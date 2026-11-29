CREATE TABLE IF NOT EXISTS message_headers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    header_name VARCHAR(128) NOT NULL,
    header_value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_message_headers_message_id ON message_headers(message_id);
