use crate::error::{AppError, AppResult};
use crate::mail::crypto::{decrypt_at_rest, encrypt_at_rest};
use crate::modules::attachments::models::AttachmentEntity;
use crate::modules::attachments::repositories::AttachmentRepository;
use crate::storage::LocalStorage;
use rand::rngs::OsRng;
use rand::RngCore;
use sha2::{Digest, Sha256};
use std::path::PathBuf;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct AttachmentService {
    repo: AttachmentRepository,
    master_key_hex: String,
    storage: LocalStorage,
}

impl AttachmentService {
    pub fn new(
        repo: AttachmentRepository,
        master_key_hex: String,
        storage_root: impl Into<PathBuf>,
    ) -> Self {
        Self {
            repo,
            master_key_hex,
            storage: LocalStorage::new(storage_root),
        }
    }

    pub async fn init_upload(
        &self,
        mailbox_id: Uuid,
        filename: &str,
        content_type: &str,
        total_size_bytes: i64,
        total_chunks: i32,
    ) -> AppResult<Uuid> {
        if filename.trim().is_empty() || total_chunks <= 0 {
            return Err(AppError::InvalidInput("Metadata upload lampiran tidak valid".into()));
        }
        let mut salt = [0u8; 32];
        OsRng.fill_bytes(&mut salt);
        let session = self
            .repo
            .create_session(
                mailbox_id,
                filename.trim(),
                content_type.trim(),
                total_size_bytes,
                total_chunks,
                &salt,
            )
            .await?;
        Ok(session.id)
    }

    pub async fn upload_chunk(
        &self,
        session_id: Uuid,
        chunk_index: i32,
        data: &[u8],
        expected_sha256: &str,
    ) -> AppResult<(Uuid, bool)> {
        if chunk_index == 0 && is_executable_magic_bytes(data) {
            return Err(AppError::InvalidInput(
                "File executable ditolak oleh pemindai keamanan".into(),
            ));
        }

        let session = self
            .repo
            .find_session(session_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Sesi upload tidak ditemukan".into()))?;

        let mut hasher = Sha256::new();
        hasher.update(data);
        let actual_sha = hex::encode(hasher.finalize());
        if !expected_sha256.is_empty() && actual_sha != expected_sha256 {
            return Err(AppError::InvalidInput("Checksum chunk SHA-256 tidak cocok".into()));
        }

        let chunk_uuid = Uuid::new_v4();
        let encrypted = encrypt_at_rest(&self.master_key_hex, chunk_uuid, data)?;
        self.storage
            .write_encrypted_object("attachment_chunks", chunk_uuid, &encrypted.ciphertext)
            .await?;

        let uploaded_count = self
            .repo
            .record_chunk(
                session_id,
                chunk_index,
                chunk_uuid,
                &encrypted.nonce,
                &actual_sha,
                data.len() as i32,
            )
            .await?;

        let completed = uploaded_count >= i64::from(session.total_chunks);
        if completed {
            self.repo.mark_session_completed(session_id).await?;
        }
        Ok((chunk_uuid, completed))
    }

    pub async fn download_attachment(&self, id: Uuid) -> AppResult<(AttachmentEntity, Vec<u8>)> {
        let att = self
            .repo
            .find_attachment(id)
            .await?
            .ok_or_else(|| AppError::NotFound("Lampiran tidak ditemukan".into()))?;

        let ciphertext = self
            .storage
            .read_encrypted_object("attachments", att.storage_object_uuid)
            .await?;
        let plain = decrypt_at_rest(
            &self.master_key_hex,
            att.storage_object_uuid,
            &att.encryption_salt,
            &att.encryption_nonce,
            &ciphertext,
        )?;
        Ok((att, plain))
    }
}

fn is_executable_magic_bytes(data: &[u8]) -> bool {
    data.starts_with(b"MZ") || data.starts_with(b"\x7fELF") || data.starts_with(b"#!")
}
