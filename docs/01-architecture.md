# Arsitektur DKAMAIL

1. **Frontend (Next.js App Router + Bun)**:
   - Komunikasi server-side langsung ke backend Rust via `@grpc/grpc-js` + `@grpc/proto-loader` (tanpa Envoy).
   - Komponen UI wajib menerima Class Model OOP (`{ model }`), layout `w-full`, dan memakai `AutocompleteSelect`.
   - Thin BFF Route Handlers di `app/api/` menjembatani SSE real-time, chunked attachment upload/download, serta `/.well-known/autoconfig` & `autodiscover`.

2. **Backend (Rust Clean Architecture)**:
   - **Pure gRPC (`tonic`)** di port `50051` dengan `tonic-reflection`.
   - **SMTP & IMAP Listeners** (`25`, `465`, `587`, `143`, `993`) memanggil Service Layer yang sama dengan gRPC handler.
   - **ORM by Code** (`src/db/orm.rs`) di atas `sqlx::QueryBuilder` & `sqlx::FromRow`.
   - **Aturan Struktur**: Semua modul Rust memakai folder + `mod.rs` dengan batas maksimal **250 baris per file**.
