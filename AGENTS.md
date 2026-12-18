# Workspace Rules & Architecture Blueprint (DKAMAIL)

Dokumen ini adalah panduan resmi arsitektur, konvensi kode, dan aturan kerja untuk **DKAMAIL**. Setiap agent dan developer **wajib** mematuhi seluruh standar di bawah ini pada setiap fase pengembangan.

---

## 1. Aturan Kualitas & Alur Kerja (`*RULE*`)

1. **Zero Warning, Zero Error**:
   - **Backend (Rust)**: Wajib lolos `cargo check` dan `cargo clippy --all-targets -- -D warnings` setelah setiap perubahan.
   - **Frontend (Next.js / TypeScript)**: Wajib lolos `bun tsc --noEmit` dan `bun run lint` (`--max-warnings 0`) tanpa error maupun warning.
2. **Batas Maksimal 250 Baris Per File**:
   - Setiap file (`.rs`, `.ts`, `.tsx`, `.proto`, `.sql`, `.md`) **maksimal 250 baris**.
   - Jika mendekati atau melebihi 250 baris, **wajib dipecah** ke dalam subfolder/submodule yang rapi dengan `mod.rs` (Rust) atau helper module terpisah (TypeScript).
3. **Dilarang Mengakali Kode**:
   - Jika terdapat ambiguitas requirement atau kendala teknis, jangan membuat workaround/hack. Berikan umpan balik dan opsi solusi yang jelas kepada pengguna.
4. **Dokumentasi Wajib (`docs/`, `README.md`, `AGENTS.md`)**:
   - Setiap perubahan arsitektur, ERD, proto, atau alur protokol wajib dicatat di `docs/` dan disinkronkan dengan `README.md` serta `AGENTS.md`.
5. **Dilarang Efek AI Slop & Ikon Spark**:
   - Dilarang menambahkan elemen dekoratif AI slop, ikon spark (`Sparkles`, `Wand2`), atau badge generatif yang tidak diminta. Gunakan ikon fungsional (`Mail`, `Inbox`, `Shield`, `Server`, `SlidersHorizontal`, `RefreshCw`).

---

## 2. Arsitektur Backend (Rust + Pure gRPC + SMTP/IMAP Engine)

Backend dibangun dengan **Rust** menggunakan **Pure gRPC (`tonic`)** untuk seluruh API web/BFF (tanpa `axum`/`actix`), serta **Protocol Listeners** independen untuk **SMTP (`25`, `465`, `587`)** dan **IMAP (`143`, `993`)** yang memanggil **Service Layer** yang sama.

### 2.1 Struktur Direktori & Aturan `mod.rs`
- Setiap domain dan sub-komponen di `backend/src/` **wajib** menggunakan folder + `mod.rs` dengan prefix nama file yang rapi:
  ```text
  backend/src/modules/<domain>/
  ├── mod.rs
  ├── models/mod.rs        # Domain struct, DTO, impl Entity + sqlx::FromRow
  ├── repositories/mod.rs  # ORM by code di atas sqlx (BaseRepository<T> + QueryBuilder)
  ├── services/mod.rs      # Business logic & orkestrasi
  ├── handler/mod.rs       # Implementasi tonic gRPC Service trait
  └── <child_entity>/      # Subfolder wajib untuk setiap child table
      ├── mod.rs
      ├── models/mod.rs
      ├── repositories/mod.rs
      ├── services/mod.rs
      └── handler/mod.rs
  ```

### 2.2 ORM by Code di Atas `sqlx` & Migrasi Ternormalisasi
- Gunakan **custom lightweight ORM by code** di `src/db/orm.rs` (`trait Entity`, `BaseRepository<T>`, `QueryBuilder` wrapper di atas `sqlx::QueryBuilder` + `sqlx::FromRow`) dengan parameter binding aman; dilarang memakai ORM eksternal berat.
- **Standar Migrasi (`migrations/`)**:
  - Seluruh tabel wajib ternormalisasi (3NF) dengan prefix parent–child yang jelas.
  - 1 tabel = 1 pasang file: `NNN_create_<table_name>.up.sql` & `.down.sql`.
  - **Dilarang keras** menulis `INSERT` di dalam `migrations/`; data awal ditempatkan di `src/seeders/` (dijalankan via CLI `cargo run -- seed`).

### 2.3 Standar Protobuf & Dynamic `build.rs`
- Setiap modul di `backend/proto/<domain>/` wajib dipisah menjadi 2 file: `<entity>.common.proto` (message/enum) dan `<entity>.proto` (service/rpc).
- `build.rs` memindai `proto/` secara rekursif dan menghasilkan `dkamail_descriptor.bin` untuk **gRPC Server Reflection** (`tonic-reflection`).

### 2.4 Mail Protocol, Cloudflare DNS & Enkripsi At-Rest
- **SMTP & IMAP Standar**: Port `25` (Inbound MTA), `587` (Submission STARTTLS), `465` (SMTPS), `143` (IMAP STARTTLS), `993` (IMAPS + IDLE), mendukung **App Passwords** untuk klien pihak ketiga.
- **Cloudflare DNS**: Modul `domains` menghasilkan record `A`/`AAAA` (Proxy OFF), `MX`, `TXT` (`v=spf1`, DKIM `_domainkey`, DMARC `_dmarc`), serta `Autoconfig`/`Autodiscover` + verifikasi propagasi DNS via `hickory-resolver`.
- **Enkripsi At-Rest**: Raw MIME & attachment dienkripsi per-objek dengan **AES-256-GCM** melalui **HKDF-SHA256** (`MasterKey` + `salt` + `object_uuid`).

---

## 3. Arsitektur Frontend (Next.js App Router + `@grpc/grpc-js`)

Frontend menggunakan **Next.js terbaru (App Router)** dengan **Bun** dan berkomunikasi langsung ke backend Rust via **`@grpc/grpc-js` + `@grpc/proto-loader` (tanpa Envoy)**.

1. **Component Model Pattern**: Komponen reusable wajib menerima satu objek **Class Model** (`{ model }`) dari `src/lib/models/`, bukan banyak prop primitif terpisah.
2. **Full-Width & Deep Nested Routes**: Layout Webmail dan Admin Console wajib `w-full`. Halaman list terpisah dari `/create`, dan halaman detail memakai nested routes + route-based tabs.
3. **Modern Autocomplete**: Dilarang memakai native `<select>`; wajib memakai `<AutocompleteSelect model={AutocompleteSelectModel} />`.
4. **Thin BFF Streaming**: `app/api/**/route.ts` menjembatani SSE notifikasi inbox, chunked attachment upload/download, serta endpoint `/.well-known/autoconfig` & `autodiscover`.
5. **Domain Route Structure**: Route webmail berada di `app/(mail)/mail/` dan dikelompokkan ke `folders/`, `threads/`, `compose/`, `contacts/`, `labels/`, serta `settings/`. Route admin berada di `app/(administration)/admin/` dan dikelompokkan ke `operations/` serta `mail/`. URL publik mengikuti segmen tersebut (`/mail/...`, `/admin/...`); setiap perubahan wajib menyinkronkan link, redirect, dan `revalidatePath`.

---

## 4. Standar RBAC Bertingkat

- Proteksi gRPC (`AuthContext::require_permission`) dan UI (`hasPermission`) wajib mengevaluasi **wildcard permission pattern** (`*`, `sys.*`, `domain.*`, `mailbox.*`, `<scope>.<module>.<submodule>:<action>`), bukan hardcode nama role.
- Tiga level scope: `application` (`sys.*`), `domain` (`domain.*`), dan `mailbox` (`mailbox.*`).
