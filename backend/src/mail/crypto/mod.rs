use crate::error::{AppError, AppResult};
use aes_gcm::aead::{Aead, KeyInit};
use aes_gcm::{Aes256Gcm, Nonce};
use hkdf::Hkdf;
use rand::rngs::OsRng;
use rand::RngCore;
use sha2::Sha256;
use uuid::Uuid;

pub struct EncryptedPayload {
    pub ciphertext: Vec<u8>,
    pub salt: Vec<u8>,
    pub nonce: Vec<u8>,
}

pub fn encrypt_at_rest(
    master_key_hex: &str,
    object_uuid: Uuid,
    plaintext: &[u8],
) -> AppResult<EncryptedPayload> {
    let mut salt = [0u8; 32];
    let mut nonce_bytes = [0u8; 12];
    OsRng.fill_bytes(&mut salt);
    OsRng.fill_bytes(&mut nonce_bytes);

    let key = derive_key(master_key_hex, &salt, object_uuid)?;
    let cipher = Aes256Gcm::new_from_slice(&key)
        .map_err(|e| AppError::Internal(format!("Gagal inisialisasi AES-256-GCM: {e}")))?;

    let ciphertext = cipher
        .encrypt(Nonce::from_slice(&nonce_bytes), plaintext)
        .map_err(|e| AppError::Internal(format!("Gagal enkripsi payload: {e}")))?;

    Ok(EncryptedPayload {
        ciphertext,
        salt: salt.to_vec(),
        nonce: nonce_bytes.to_vec(),
    })
}

#[allow(dead_code)]
pub fn decrypt_at_rest(
    master_key_hex: &str,
    object_uuid: Uuid,
    salt: &[u8],
    nonce: &[u8],
    ciphertext: &[u8],
) -> AppResult<Vec<u8>> {
    if nonce.len() != 12 {
        return Err(AppError::Internal("Panjang nonce AES-GCM tidak valid".into()));
    }

    let key = derive_key(master_key_hex, salt, object_uuid)?;
    let cipher = Aes256Gcm::new_from_slice(&key)
        .map_err(|e| AppError::Internal(format!("Gagal inisialisasi AES-256-GCM: {e}")))?;

    cipher
        .decrypt(Nonce::from_slice(nonce), ciphertext)
        .map_err(|_| AppError::Internal("Gagal dekripsi payload".into()))
}

fn derive_key(master_key_hex: &str, salt: &[u8], object_uuid: Uuid) -> AppResult<[u8; 32]> {
    let master_bytes = hex::decode(master_key_hex.trim())
        .map_err(|_| AppError::Internal("MASTER_ENCRYPTION_KEY bukan hex valid".into()))?;
    let hk = Hkdf::<Sha256>::new(Some(salt), &master_bytes);
    let mut okm = [0u8; 32];
    hk.expand(object_uuid.as_bytes(), &mut okm)
        .map_err(|_| AppError::Internal("HKDF expand gagal".into()))?;
    Ok(okm)
}
