use crate::error::{AppError, AppResult};
use rustls::client::danger::{HandshakeSignatureValid, ServerCertVerified, ServerCertVerifier};
use rustls::pki_types::{CertificateDer, PrivateKeyDer, ServerName, UnixTime};
use rustls::{ClientConfig, DigitallySignedStruct, ServerConfig, SignatureScheme};
use sqlx::PgPool;
use std::io::BufReader;
use std::sync::Arc;
use tokio_rustls::{TlsAcceptor, TlsConnector};

pub async fn load_or_generate_tls_acceptor(
    pool: &PgPool,
    hostname: &str,
) -> AppResult<TlsAcceptor> {
    let row: Option<(String, String)> = sqlx::query_as(
        "SELECT cert_pem, key_pem FROM security_certificates WHERE is_active = TRUE ORDER BY created_at DESC LIMIT 1",
    )
    .fetch_optional(pool)
    .await?;

    let (cert_pem, key_pem) = match row {
        Some(pair) => pair,
        None => {
            let cert = rcgen::generate_simple_self_signed(vec![hostname.to_string()])
                .map_err(|e| AppError::Internal(format!("Gagal generate TLS cert: {e}")))?;
            (cert.cert.pem(), cert.key_pair.serialize_pem())
        }
    };

    let certs: Vec<CertificateDer<'static>> =
        rustls_pemfile::certs(&mut BufReader::new(cert_pem.as_bytes()))
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| AppError::Internal(format!("Cert PEM tidak valid: {e}")))?;

    let key: PrivateKeyDer<'static> =
        rustls_pemfile::private_key(&mut BufReader::new(key_pem.as_bytes()))
            .map_err(|e| AppError::Internal(format!("Key PEM tidak valid: {e}")))?
            .ok_or_else(|| AppError::Internal("Private key PEM kosong".into()))?;

    let provider = Arc::new(rustls::crypto::ring::default_provider());
    let server_cfg = ServerConfig::builder_with_provider(provider)
        .with_safe_default_protocol_versions()
        .map_err(|e| AppError::Internal(e.to_string()))?
        .with_no_client_auth()
        .with_single_cert(certs, key)
        .map_err(|e| AppError::Internal(format!("ServerConfig TLS gagal: {e}")))?;

    Ok(TlsAcceptor::from(Arc::new(server_cfg)))
}

#[derive(Debug)]
struct OpportunisticMxVerifier;

impl ServerCertVerifier for OpportunisticMxVerifier {
    fn verify_server_cert(
        &self,
        _end_entity: &CertificateDer<'_>,
        _intermediates: &[CertificateDer<'_>],
        _server_name: &ServerName<'_>,
        _ocsp_response: &[u8],
        _now: UnixTime,
    ) -> Result<ServerCertVerified, rustls::Error> {
        Ok(ServerCertVerified::assertion())
    }

    fn verify_tls12_signature(
        &self,
        _message: &[u8],
        _cert: &CertificateDer<'_>,
        _dss: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        Ok(HandshakeSignatureValid::assertion())
    }

    fn verify_tls13_signature(
        &self,
        _message: &[u8],
        _cert: &CertificateDer<'_>,
        _dss: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        Ok(HandshakeSignatureValid::assertion())
    }

    fn supported_verify_schemes(&self) -> Vec<SignatureScheme> {
        vec![
            SignatureScheme::RSA_PKCS1_SHA256,
            SignatureScheme::RSA_PSS_SHA256,
            SignatureScheme::ECDSA_NISTP256_SHA256,
            SignatureScheme::ED25519,
        ]
    }
}

pub fn build_opportunistic_tls_connector() -> AppResult<TlsConnector> {
    let provider = Arc::new(rustls::crypto::ring::default_provider());
    let cfg = ClientConfig::builder_with_provider(provider)
        .with_safe_default_protocol_versions()
        .map_err(|e| AppError::Internal(e.to_string()))?
        .dangerous()
        .with_custom_certificate_verifier(Arc::new(OpportunisticMxVerifier))
        .with_no_client_auth();
    Ok(TlsConnector::from(Arc::new(cfg)))
}
