use crate::error::{AppError, AppResult};
use crate::mail::crypto::encrypt_at_rest;
use crate::mail::dkim::generate_rsa_dkim_key;
use crate::mail::dns::build_cloudflare_records;
use crate::modules::auth::repositories::AuthRepository;
use crate::storage::LocalStorage;
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use chrono::{Duration, Utc};
use serde::Serialize;
use sqlx::{PgConnection, PgPool};
use uuid::Uuid;

#[derive(Serialize)]
struct DemoBody {
    text: String,
    html: String,
}

const SENDERS: [(&str, &str); 10] = [
    ("GitHub Notifications", "notifications@github.com"),
    ("Cloudflare Billing", "billing@cloudflare.com"),
    ("AWS Security", "security-noreply@amazonaws.com"),
    ("Stripe Payouts", "support@stripe.com"),
    ("Vercel Deploy", "notifications@vercel.com"),
    ("Midtrans Ops", "ops@midtrans.com"),
    ("Budi Santoso", "budi.santoso@client-corp.id"),
    ("Siti Rahmawati", "siti@finance-partner.co.id"),
    ("DevOps Alert", "alerts@monitoring.dkaapis.com"),
    ("Google Workspace", "workspace-noreply@google.com"),
];

const TOPICS: [(&str, &str); 10] = [
    ("Pull Request #412 Merged: SMTP TLS Handshake", "Branch feat/smtp-starttls berhasil di-merge ke main dengan semua unit test lolos."),
    ("Invoice Pembayaran Domain & DNS Cloudflare", "Tagihan bulanan layanan DNS Enterprise Anda telah tersedia untuk ditinjau."),
    ("Peringatan Login Baru dari IP 103.47.132.18", "Terdeteksi sesi login baru pada konsol produksi. Abaikan jika ini Anda."),
    ("Laporan Payout Mingguan Berhasil Diproses", "Dana sebesar Rp 24.500.000 telah dijadwalkan untuk transfer ke rekening utama."),
    ("Deployment Production dkamail-ui Sukses", "Build Next.js App Router selesai dalam 38 detik dan aktif di edge network."),
    ("Rekonsiliasi Transaksi Virtual Account Harian", "Berikut ringkasan 128 transaksi berhasil dan 2 transaksi kadaluarsa hari ini."),
    ("Permintaan Penawaran Integrasi Mail Server", "Halo tim DKA, kami tertarik mengimplementasikan DKAMAIL untuk 250 karyawan."),
    ("Konfirmasi Jadwal Meeting Audit Keamanan Q4", "Mohon konfirmasi ketersediaan waktu pada hari Kamis pukul 10:00 WITA."),
    ("CPU & Memory Cluster Rust gRPC Normal (18%)", "Laporan kesehatan node produksi selama 24 jam terakhir tanpa downtime."),
    ("Pembaruan Kebijakan DMARC & SPF Eksternal", "Pastikan record TXT SPF Anda mencakup IP publik server mail terbaru."),
];

pub async fn seed_demo_data(
    pool: &PgPool,
    master_key_hex: &str,
    storage_root: &str,
) -> AppResult<()> {
    let mut tx = pool.begin().await?;

    let user = AuthRepository::find_user_by_email_with(&mut *tx, "superadmin@dkaapis.com")
        .await?
        .ok_or_else(|| AppError::NotFound("Super admin belum di-seed".into()))?;

    let domain_id = ensure_demo_domain(&mut tx, master_key_hex).await?;
    let mailbox_id = ensure_demo_mailbox(&mut tx, user.id, domain_id).await?;
    let inbox_id = ensure_demo_folders(&mut tx, mailbox_id).await?;

    seed_100_inbox_emails(&mut tx, mailbox_id, inbox_id, master_key_hex, storage_root).await?;
    seed_demo_contacts(&mut tx, user.id).await?;

    tx.commit().await?;
    Ok(())
}

async fn ensure_demo_domain(conn: &mut PgConnection, master_key_hex: &str) -> AppResult<Uuid> {
    if let Some(id) = sqlx::query_scalar::<_, Uuid>("SELECT id FROM domains WHERE name = 'dkaapis.com'")
        .fetch_optional(&mut *conn)
        .await?
    {
        return Ok(id);
    }

    let domain_id: Uuid = sqlx::query_scalar(
        "INSERT INTO domains (name, mail_host, is_verified) VALUES ('dkaapis.com', 'mail.dkaapis.com', TRUE) RETURNING id",
    )
    .fetch_one(&mut *conn)
    .await?;

    let dkim = generate_rsa_dkim_key("dkamail")?;
    let enc = encrypt_at_rest(master_key_hex, domain_id, dkim.private_key_pem.as_bytes())?;
    let encoded = format!("{}:{}:{}", B64.encode(&enc.salt), B64.encode(&enc.nonce), B64.encode(&enc.ciphertext));
    sqlx::query("INSERT INTO domain_dkim_keys (domain_id, selector, public_key_txt, encrypted_private_key) VALUES ($1, 'dkamail', $2, $3)")
        .bind(domain_id).bind(&dkim.public_key_txt).bind(&encoded).execute(&mut *conn).await?;

    for rec in build_cloudflare_records("dkaapis.com", "mail.dkaapis.com", "203.0.113.10", "dkamail", &dkim.public_key_txt) {
        sqlx::query("INSERT INTO domain_dns_records (domain_id, record_type, host_name, record_value, priority, proxied, is_verified) VALUES ($1, $2, $3, $4, $5, $6, TRUE)")
            .bind(domain_id).bind(&rec.record_type).bind(&rec.host_name).bind(&rec.record_value).bind(rec.priority).bind(rec.proxied)
            .execute(&mut *conn).await?;
    }
    Ok(domain_id)
}

async fn ensure_demo_mailbox(conn: &mut PgConnection, user_id: Uuid, domain_id: Uuid) -> AppResult<Uuid> {
    if let Some(id) = sqlx::query_scalar::<_, Uuid>("SELECT id FROM mailboxes WHERE email_address = 'superadmin@dkaapis.com'")
        .fetch_optional(&mut *conn)
        .await?
    {
        return Ok(id);
    }
    let id: Uuid = sqlx::query_scalar(
        "INSERT INTO mailboxes (user_id, domain_id, local_part, email_address, display_name) VALUES ($1, $2, 'superadmin', 'superadmin@dkaapis.com', 'DKAMAIL Super Admin') RETURNING id",
    )
    .bind(user_id).bind(domain_id).fetch_one(&mut *conn).await?;
    sqlx::query("INSERT INTO mailbox_quotas (mailbox_id) VALUES ($1) ON CONFLICT DO NOTHING")
        .bind(id).execute(&mut *conn).await?;
    Ok(id)
}

async fn ensure_demo_folders(conn: &mut PgConnection, mailbox_id: Uuid) -> AppResult<Uuid> {
    let folders = [
        ("Inbox", "inbox", Some("inbox")),
        ("Outbox", "outbox", None),
        ("Sent", "sent", Some("sent")),
        ("Drafts", "drafts", Some("drafts")),
        ("Spam", "spam", Some("spam")),
        ("Trash", "trash", Some("trash")),
    ];
    for (name, slug, role) in folders {
        sqlx::query("INSERT INTO folders (mailbox_id, name, slug, system_role) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING")
            .bind(mailbox_id).bind(name).bind(slug).bind(role).execute(&mut *conn).await?;
    }
    let inbox_id: Uuid = sqlx::query_scalar("SELECT id FROM folders WHERE mailbox_id = $1 AND slug = 'inbox'")
        .bind(mailbox_id).fetch_one(&mut *conn).await?;
    Ok(inbox_id)
}

async fn seed_100_inbox_emails(
    conn: &mut PgConnection,
    mailbox_id: Uuid,
    inbox_id: Uuid,
    master_key_hex: &str,
    storage_root: &str,
) -> AppResult<()> {
    let existing: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM messages WHERE mailbox_id = $1")
        .bind(mailbox_id).fetch_one(&mut *conn).await?;
    if existing >= 100 {
        return Ok(());
    }

    let storage = LocalStorage::new(storage_root);
    for i in 0..100_i64 {
        let (sender_name, sender_email) = SENDERS[(i as usize) % SENDERS.len()];
        let (subj_base, body_base) = TOPICS[((i / 2) as usize) % TOPICS.len()];
        let subject = format!("{subj_base} (#{:03})", i + 1);
        let is_unread = i % 3 == 0;
        let is_starred = i % 7 == 0;
        let ts = Utc::now() - Duration::hours(i * 3);

        let thread_id: Uuid = sqlx::query_scalar(
            "INSERT INTO threads (mailbox_id, subject_normalized, snippet, unread_count, is_starred, last_message_at) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
        )
        .bind(mailbox_id).bind(&subject).bind(body_base).bind(if is_unread { 1 } else { 0 }).bind(is_starred).bind(ts)
        .fetch_one(&mut *conn).await?;

        let object_uuid = Uuid::new_v4();
        let body_json = serde_json::to_vec(&DemoBody {
            text: format!("Halo Admin,\n\n{body_base}\n\nSalam,\n{sender_name}"),
            html: format!("<p>Halo Admin,</p><p>{body_base}</p><p>Salam,<br/><strong>{sender_name}</strong></p>"),
        }).map_err(|e| AppError::Internal(e.to_string()))?;

        let enc = encrypt_at_rest(master_key_hex, object_uuid, &body_json)?;
        storage.write_encrypted_object("messages", object_uuid, &enc.ciphertext).await?;

        let uid: i64 = sqlx::query_scalar("UPDATE folders SET uid_next = uid_next + 1 WHERE id = $1 RETURNING uid_next - 1")
            .bind(inbox_id).fetch_one(&mut *conn).await?;
        let rfc_id = format!("<demo-{i:03}@dkaapis.com>");

        let msg_id: Uuid = sqlx::query_scalar(
            "INSERT INTO messages (mailbox_id, thread_id, folder_id, imap_uid, rfc_message_id, subject, snippet, size_bytes, storage_object_uuid, encryption_salt, encryption_nonce, received_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id",
        )
        .bind(mailbox_id).bind(thread_id).bind(inbox_id).bind(uid).bind(&rfc_id).bind(&subject).bind(body_base)
        .bind(body_json.len() as i64).bind(object_uuid).bind(&enc.salt).bind(&enc.nonce).bind(ts)
        .fetch_one(&mut *conn).await?;

        sqlx::query("INSERT INTO message_recipients (message_id, recipient_type, display_name, email_address) VALUES ($1, 'from', $2, $3)")
            .bind(msg_id).bind(sender_name).bind(sender_email).execute(&mut *conn).await?;
        sqlx::query("INSERT INTO message_recipients (message_id, recipient_type, display_name, email_address) VALUES ($1, 'to', 'Super Admin', 'superadmin@dkaapis.com')")
            .bind(msg_id).execute(&mut *conn).await?;
    }
    Ok(())
}

async fn seed_demo_contacts(conn: &mut PgConnection, user_id: Uuid) -> AppResult<()> {
    for (name, email) in SENDERS {
        sqlx::query("INSERT INTO contacts (user_id, full_name, email_address) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING")
            .bind(user_id).bind(name).bind(email).execute(&mut *conn).await?;
    }
    for group in ["Engineering", "Clients", "Vendors"] {
        sqlx::query("INSERT INTO contact_groups (user_id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING")
            .bind(user_id).bind(group).execute(&mut *conn).await?;
    }
    Ok(())
}
