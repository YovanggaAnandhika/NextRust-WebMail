CREATE TABLE IF NOT EXISTS outbound_queue_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    queue_id UUID NOT NULL REFERENCES outbound_queue(id) ON DELETE CASCADE,
    mx_host VARCHAR(255) NOT NULL,
    smtp_code INTEGER,
    response_message TEXT NOT NULL,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outbound_queue_attempts_queue_id ON outbound_queue_attempts(queue_id);
