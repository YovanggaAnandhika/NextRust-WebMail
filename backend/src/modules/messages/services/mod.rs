pub mod folders;

use crate::db::orm::PageQuery;
use crate::error::{AppError, AppResult};
use crate::mail::crypto::{decrypt_at_rest, encrypt_at_rest};
use crate::mail::mime::{extract_snippet, normalize_subject};
use crate::modules::mailboxes::repositories::MailboxRepository;
use crate::modules::messages::models::{MessageEntity, MessageRecipientEntity, ThreadEntity};
use crate::modules::messages::repositories::mutations::NewMessageRecord;
use crate::modules::messages::repositories::MessageRepository;
use crate::storage::LocalStorage;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use uuid::Uuid;

#[derive(Debug, Serialize, Deserialize)]
struct StoredBodyPayload {
    text: String,
    html: String,
}

pub struct SendMailInput<'a> {
    pub mailbox_id: Uuid,
    pub to_addresses: &'a [String],
    pub cc_addresses: &'a [String],
    pub bcc_addresses: &'a [String],
    pub subject: &'a str,
    pub body_text: &'a str,
    pub body_html: &'a str,
    pub in_reply_to: Option<&'a str>,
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
    storage: LocalStorage,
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
            storage: LocalStorage::new(storage_root),
        }
    }

    pub async fn list_threads(
        &self,
        mailbox_id: Uuid,
        folder_slug: &str,
        search: Option<&str>,
        filter_mode: Option<&str>,
        page: PageQuery,
    ) -> AppResult<(Vec<ThreadEntity>, i64)> {
        if folder_slug == "all" {
            return self
                .repo
                .list_threads_all(mailbox_id, search, filter_mode, page)
                .await;
        }
        if folder_slug == "starred" {
            return self
                .repo
                .list_threads_all(mailbox_id, search, Some("starred"), page)
                .await;
        }
        let folder_id = self
            .repo
            .find_folder_id(mailbox_id, folder_slug)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("Folder '{folder_slug}' tidak ditemukan")))?;
        self.repo
            .list_threads(mailbox_id, folder_id, search, filter_mode, page)
            .await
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

    pub async fn send_mail(&self, input: SendMailInput<'_>) -> AppResult<(Uuid, Uuid)> {
        if input.to_addresses.is_empty() {
            return Err(AppError::InvalidInput("Minimal satu penerima wajib diisi".into()));
        }

        let mailbox = self
            .mailbox_repo
            .find_by_id(input.mailbox_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Mailbox pengirim tidak ditemukan".into()))?;

        let sent_folder = self
            .repo
            .find_folder_id(input.mailbox_id, "sent")
            .await?
            .ok_or_else(|| AppError::Internal("Folder Sent tidak ditemukan".into()))?;

        let snippet = extract_snippet(input.body_text, 140);
        let norm_sub = normalize_subject(input.subject);
        let thread = self
            .repo
            .create_thread(input.mailbox_id, &norm_sub, &snippet, 0)
            .await?;

        let object_uuid = Uuid::new_v4();
        let payload_json = serde_json::to_vec(&StoredBodyPayload {
            text: input.body_text.to_string(),
            html: input.body_html.to_string(),
        })
        .map_err(|e| AppError::Internal(e.to_string()))?;
        let encrypted = encrypt_at_rest(&self.master_key_hex, object_uuid, &payload_json)?;
        self.storage
            .write_encrypted_object("messages", object_uuid, &encrypted.ciphertext)
            .await?;

        let rfc_id = format!("<{}@dkamail.local>", Uuid::new_v4());
        let msg = self
            .repo
            .create_message(NewMessageRecord {
                mailbox_id: input.mailbox_id,
                thread_id: thread.id,
                folder_id: sent_folder,
                rfc_message_id: &rfc_id,
                in_reply_to: input.in_reply_to,
                subject: input.subject,
                snippet: &snippet,
                size_bytes: payload_json.len() as i64,
                storage_object_uuid: object_uuid,
                salt: &encrypted.salt,
                nonce: &encrypted.nonce,
            })
            .await?;

        self.repo
            .add_recipient(msg.id, "from", Some(&mailbox.display_name), &mailbox.email_address)
            .await?;

        for (rtype, list) in [
            ("to", input.to_addresses),
            ("cc", input.cc_addresses),
            ("bcc", input.bcc_addresses),
        ] {
            for addr in list {
                self.repo.add_recipient(msg.id, rtype, None, addr).await?;
                self.repo
                    .enqueue_outbound(msg.id, &mailbox.email_address, addr)
                    .await?;
            }
        }

        Ok((msg.id, thread.id))
    }

    pub async fn update_thread_flags(
        &self,
        thread_id: Uuid,
        mark_read: bool,
        mark_unread: bool,
        toggle_star: bool,
        move_to_folder_slug: Option<&str>,
    ) -> AppResult<()> {
        if mark_read {
            self.repo.mark_thread_read(thread_id).await?;
        } else if mark_unread {
            self.repo.mark_thread_unread(thread_id).await?;
        }
        if toggle_star {
            self.repo.toggle_thread_star(thread_id).await?;
        }
        if let Some(slug) = move_to_folder_slug {
            if let Some(thread) = self.repo.find_thread(thread_id).await? {
                let target_id = if slug == "archive" {
                    Some(self.repo.ensure_archive_folder(thread.mailbox_id).await?)
                } else {
                    self.repo.find_folder_id(thread.mailbox_id, slug).await?
                };
                if let Some(folder_id) = target_id {
                    self.repo.move_thread_folder(thread_id, folder_id).await?;
                }
            }
        }
        Ok(())
    }

    pub async fn bulk_update_thread_flags(
        &self,
        thread_ids: &[Uuid],
        mark_read: bool,
        mark_unread: bool,
        toggle_star: bool,
        move_to_folder_slug: Option<&str>,
    ) -> AppResult<()> {
        for &id in thread_ids {
            self.update_thread_flags(id, mark_read, mark_unread, toggle_star, move_to_folder_slug)
                .await?;
        }
        Ok(())
    }

    pub async fn get_folder_counts(
        &self,
        mailbox_id: Uuid,
    ) -> AppResult<std::collections::HashMap<String, i32>> {
        self.repo.get_folder_unread_counts(mailbox_id).await
    }

    async fn read_decrypted_body(&self, msg: &MessageEntity) -> AppResult<StoredBodyPayload> {
        let ciphertext = self
            .storage
            .read_encrypted_object("messages", msg.storage_object_uuid)
            .await?;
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
