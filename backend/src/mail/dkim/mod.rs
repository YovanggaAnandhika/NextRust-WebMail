use crate::error::{AppError, AppResult};
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use pkcs8::{EncodePrivateKey, EncodePublicKey, LineEnding};
use rand::rngs::OsRng;
use rsa::RsaPrivateKey;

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
