CREATE TABLE IF NOT EXISTS attachment_upload_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES attachment_upload_sessions(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    chunk_uuid UUID NOT NULL UNIQUE,
    chunk_nonce BYTEA NOT NULL,
    sha256_checksum VARCHAR(64) NOT NULL,
    size_bytes INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (session_id, chunk_index)
);
