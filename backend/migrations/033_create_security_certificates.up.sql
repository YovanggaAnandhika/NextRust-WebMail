CREATE TABLE IF NOT EXISTS security_certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    domain_id UUID REFERENCES domains(id) ON DELETE SET NULL,
    common_name VARCHAR(255) NOT NULL,
    cert_type VARCHAR(32) NOT NULL CHECK (cert_type IN ('tls_server', 'mtls_ca', 'mtls_client')),
    pem_cert TEXT NOT NULL,
    encrypted_private_key TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
