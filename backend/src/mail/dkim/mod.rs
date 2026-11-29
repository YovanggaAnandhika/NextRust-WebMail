use crate::error::{AppError, AppResult};
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use pkcs8::{DecodePrivateKey, EncodePrivateKey, EncodePublicKey, LineEnding};
use rand::rngs::OsRng;
use rsa::pkcs1v15::SigningKey;
use rsa::signature::{SignatureEncoding, Signer};
use rsa::RsaPrivateKey;
use sha2::{Digest, Sha256};

pub struct GeneratedDkimKey {
    pub selector: String,
    pub public_key_txt: String,
    pub private_key_pem: String,
}

pub fn generate_rsa_dkim_key(selector: &str) -> AppResult<GeneratedDkimKey> {
    let private_key = RsaPrivateKey::new(&mut OsRng, 2048)
        .map_err(|e| AppError::Internal(format!("Gagal membuat RSA DKIM key: {e}")))?;
    let public_key = private_key.to_public_key();

    let private_key_pem = private_key
        .to_pkcs8_pem(LineEnding::LF)
        .map_err(|e| AppError::Internal(format!("Gagal encode private key PEM: {e}")))?
        .to_string();

    let pub_der = public_key
        .to_public_key_der()
        .map_err(|e| AppError::Internal(format!("Gagal encode public key DER: {e}")))?;

    let pub_b64 = B64.encode(pub_der.as_bytes());
    let public_key_txt = format!("v=DKIM1; k=rsa; p={pub_b64}");

    Ok(GeneratedDkimKey {
        selector: selector.to_string(),
        public_key_txt,
        private_key_pem,
    })
}

pub fn build_dkim_signature_header(
    domain: &str,
    selector: &str,
    private_key_pem: &str,
    headers_canonical: &str,
    body: &str,
) -> AppResult<String> {
    let private_key = RsaPrivateKey::from_pkcs8_pem(private_key_pem)
        .map_err(|e| AppError::Internal(format!("DKIM private key tidak valid: {e}")))?;

    let mut body_hasher = Sha256::new();
    body_hasher.update(body.as_bytes());
    let bh = B64.encode(body_hasher.finalize());

    let unsigned_header = format!(
        "v=1; a=rsa-sha256; c=relaxed/relaxed; d={domain}; s={selector}; h=from:to:subject:date; bh={bh}; b="
    );
    let signing_input = format!("{headers_canonical}\r\ndkim-signature:{unsigned_header}");

    let signing_key = SigningKey::<Sha256>::new(private_key);
    let sig = signing_key.sign(signing_input.as_bytes());
    let sig_b64 = B64.encode(sig.to_bytes());

    Ok(format!("DKIM-Signature: {unsigned_header}{sig_b64}"))
}
