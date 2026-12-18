# DKAMAIL — Self-Hosted Mail Server & Webmail Platform

**DKAMAIL** adalah platform mail server mandiri (self-hosted) ala Gmail yang menggabungkan **Webmail modern** berbasis Next.js App Router dengan **Mail Server Rust** berarsitektur Clean Architecture (Pure gRPC + SMTP/IMAP Engine + Cloudflare DNS integration).

## Fitur Utama

- **Mail Server Standar Industri**:
  - **SMTP Inbound (`25`)** dengan opportunistic STARTTLS serta verifikasi **SPF, DKIM, dan DMARC**.
  - **SMTP Submission (`587` STARTTLS & `465` SMTPS)** dan **IMAP (`143` STARTTLS & `993` IMAPS + IDLE)** yang kompatibel penuh dengan Thunderbird, Apple Mail, Outlook, maupun aplikasi pihak ketiga (menggunakan **App Passwords**).
  - **Autoconfig & Autodiscover** otomatis untuk klien desktop/mobile.
- **Integrasi DNS Cloudflare**:
  - Generator record DNS siap pakai untuk Cloudflare (`A` mail host Proxy OFF, `MX`, `SPF`, `DKIM`, `DMARC`) + pengecekan propagasi DNS real-time.
- **Keamanan & Enkripsi At-Rest**:
  - Body email (raw MIME) dan attachment dienkripsi menggunakan **AES-256-GCM** dengan kunci turunan **HKDF-SHA256**.
  - Dukungan RBAC wildcard bertingkat (`application`, `domain`, `mailbox`) dan 2FA/TOTP.
- **Webmail Modern (Next.js + gRPC)**:
  - Tampilan percakapan beruntun (*threaded view*), label/folder, composer Tiptap, lampiran terenkripsi chunked, dan notifikasi real-time via SSE → gRPC stream.

## Struktur Direktori

```text
DKAMAIL/
├── AGENTS.md               # Aturan arsitektur & konvensi kode wajib
├── Makefile                # Shortcut dev, check, lint, dan Docker build/deploy
├── compose.yml             # Stack development (Postgres, PgBouncer, ClamAV, Backend, Frontend)
├── compose.production.yml  # Stack production (Nginx Proxy Manager + standalone services)
├── docs/                   # Dokumentasi teknis & ERD
├── backend/                # Rust (tonic gRPC, sqlx ORM by code, SMTP/IMAP engine)
└── frontend/               # Next.js App Router + Bun + @grpc/grpc-js + OOP Class Models
    └── src/app/
        ├── (auth)/         # Autentikasi
        ├── (mail)/mail/    # Webmail: folders, threads, compose, contacts, labels, settings
        ├── (administration)/admin/
        │                   # Konsol admin: operations dan mail
        └── api/            # Thin BFF untuk streaming dan attachment
```

Route webmail memakai prefix `/mail/...`, sedangkan konsol admin memakai `/admin/...`. Struktur direktori dan URL dibagi berdasarkan domain agar route, navigasi, redirect, serta cache revalidation tetap konsisten.

## Quick Start (Development)

1. Jalankan dependency & stack development:
   ```bash
   docker compose up -d postgres pgbouncer clamav
   ```
2. Jalankan migrasi & seeder backend:
   ```bash
   cd backend && cargo run -- migrate && cargo run -- seed
   ```
3. Jalankan backend & frontend:
   ```bash
   # Terminal 1 (Backend)
   cd backend && cargo run -- serve

   # Terminal 2 (Frontend)
   cd frontend && bun install && bun run dev
   ```
4. Verifikasi kualitas kode (Zero Warning):
   ```bash
   make check
   ```
