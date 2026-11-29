use crate::db::orm::PageQuery;
use crate::error::{AppError, AppResult};
use crate::mail::crypto::{decrypt_at_rest, encrypt_at_rest};
use crate::mail::mime::{extract_snippet, normalize_subject};
use crate::modules::mailboxes::repositories::MailboxRepository;
use crate::modules::messages::models::{MessageEntity, MessageRecipientEntity, ThreadEntity};
use crate::modules::messages::repositories::MessageRepository;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use uuid::Uuid;

#[derive(Debug, Serialize, Deserialize)]
struct StoredBodyPayload {
    text: String,
    html: String,
}

#[derive(Debug, Clone)]
pub struct HydratedMessage {
    pub entity: MessageEntity,
    pub body_text: String,
    pub body_html: String,
    pub recipients: Vec<MessageRecipientEntity>,
    pub flags: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct MessageService {
    repo: MessageRepository,
    mailbox_repo: MailboxRepository,
    master_key_hex: String,
    storage_root: PathBuf,
}

impl MessageService {
    pub fn new(
        repo: MessageRepository,
        mailbox_repo: MailboxRepository,
        master_key_hex: String,
        storage_root: impl Into<PathBuf>,
    ) -> Self {
        Self {
            repo,
            mailbox_repo,
            master_key_hex,
            storage_root: storage_root.into(),
        }
    }

    pub async fn list_threads(
        &self,
        mailbox_id: Uuid,
        folder_slug: &str,
        search: Option<&str>,
        page: PageQuery,
    ) -> AppResult<(Vec<ThreadEntity>, i64)> {
        let folder_id = self
            .repo
            .find_folder_id(mailbox_id, folder_slug)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("Folder '{folder_slug}' tidak ditemukan")))?;
        self.repo.list_threads(mailbox_id, folder_id, search, page).await
    }

    pub async fn get_thread(&self, thread_id: Uuid) -> AppResult<(ThreadEntity, Vec<HydratedMessage>)> {
        let thread = self
            .repo
            .find_thread(thread_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Thread tidak ditemukan".into()))?;
        let raw_messages = self.repo.list_thread_messages(thread_id).await?;
        let mut out = Vec::with_capacity(raw_messages.len());

        for msg in raw_messages {
            let body = self.read_decrypted_body(&msg).await.unwrap_or(StoredBodyPayload {
                text: msg.snippet.clone(),
                html: String::new(),
            });
            let recipients = self.repo.list_recipients(msg.id).await?;
            let flags = self.repo.list_flags(msg.id).await?;
            out.push(HydratedMessage {
                entity: msg,
                body_text: body.text,
                body_html: body.html,
                recipients,
                flags,
            });
        }
        Ok((thread, out))
    }

    #[allow(clippy::too_many_arguments)]
    pub async fn send_mail(
        &self,
        mailbox_id: Uuid,
        to_addresses: &[String],
        cc_addresses: &[String],
        bcc_addresses: &[String],
        subject: &str,
        body_text: &str,
        body_html: &str,
        in_reply_to: Option<&str>,
    ) -> AppResult<(Uuid, Uuid)> {
        if to_addresses.is_empty() {
            return Err(AppError::InvalidInput("Minimal satu penerima wajib diisi".into()));
        }

        let mailbox = self
            .mailbox_repo
            .find_by_id(mailbox_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Mailbox pengirim tidak ditemukan".into()))?;

        let sent_folder = self
            .repo
            .find_folder_id(mailbox_id, "sent")
            .await?
            .ok_or_else(|| AppError::Internal("Folder Sent tidak ditemukan".into()))?;

        let snippet = extract_snippet(body_text, 140);
        let norm_sub = normalize_subject(subject);
        let thread = self.repo.create_thread(mailbox_id, &norm_sub, &snippet, 0).await?;

        let object_uuid = Uuid::new_v4();
        let payload_json = serde_json::to_vec(&StoredBodyPayload {
            text: body_text.to_string(),
            html: body_html.to_string(),
        })
        .map_err(|e| AppError::Internal(e.to_string()))?;
        let encrypted = encrypt_at_rest(&self.master_key_hex, object_uuid, &payload_json)?;
        self.write_encrypted_blob(object_uuid, &encrypted.ciphertext).await?;

        let rfc_id = format!("<{}@{}>", Uuid::new_v4(), "dkamail.local");
        let msg = self
            .repo
            .create_message(
                mailbox_id,
                thread.id,
                sent_folder,
                &rfc_id,
                in_reply_to,
                subject,
                &snippet,
                payload_json.len() as i64,
                object_uuid,
                &encrypted.salt,
                &encrypted.nonce,
            )
            .await?;

        self.repo
            .add_recipient(msg.id, "from", Some(&mailbox.display_name), &mailbox.email_address)
            .await?;

        for addr in to_addresses {
            self.repo.add_recipient(msg.id, "to", None, addr).await?;
            self.repo.enqueue_outbound(msg.id, &mailbox.email_address, addr).await?;
        }
        for addr in cc_addresses {
            self.repo.add_recipient(msg.id, "cc", None, addr).await?;
            self.repo.enqueue_outbound(msg.id, &mailbox.email_address, addr).await?;
        }
        for addr in bcc_addresses {
            self.repo.add_recipient(msg.id, "bcc", None, addr).await?;
            self.repo.enqueue_outbound(msg.id, &mailbox.email_address, addr).await?;
        }

        Ok((msg.id, thread.id))
    }

    pub async fn update_thread_flags(
        &self,
        thread_id: Uuid,
        mark_read: bool,
        toggle_star: bool,
        move_to_folder_slug: Option<&str>,
    ) -> AppResult<()> {
        if mark_read {
            self.repo.mark_thread_read(thread_id).await?;
        }
        if toggle_star {
            self.repo.toggle_thread_star(thread_id).await?;
        }
        if let Some(slug) = move_to_folder_slug {
            if let Some(thread) = self.repo.find_thread(thread_id).await? {
                if let Some(folder_id) = self.repo.find_folder_id(thread.mailbox_id, slug).await? {
                    self.repo.move_thread_folder(thread_id, folder_id).await?;
                }
            }
        }
        Ok(())
    }

    async fn write_encrypted_blob(&self, object_uuid: Uuid, ciphertext: &[u8]) -> AppResult<()> {
        let dir = self.storage_root.join("messages");
        tokio::fs::create_dir_all(&dir)
            .await
            .map_err(|e| AppError::Internal(format!("Gagal buat folder storage: {e}")))?;
        let path = dir.join(format!("{object_uuid}.enc"));
        tokio::fs::write(path, ciphertext)
            .await
            .map_err(|e| AppError::Internal(format!("Gagal simpan blob terenkripsi: {e}")))?;
        Ok(())
    }

    async fn read_decrypted_body(&self, msg: &MessageEntity) -> AppResult<StoredBodyPayload> {
        let path = self.storage_root.join("messages").join(format!("{}.enc", msg.storage_object_uuid));
        let ciphertext = tokio::fs::read(path)
            .await
            .map_err(|e| AppError::Internal(format!("Gagal baca blob pesan: {e}")))?;
        let plain = decrypt_at_rest(
            &self.master_key_hex,
            msg.storage_object_uuid,
            &msg.encryption_salt,
            &msg.encryption_nonce,
            &ciphertext,
        )?;
        serde_json::from_slice(&plain).map_err(|e| AppError::Internal(e.to_string()))
    }
}
