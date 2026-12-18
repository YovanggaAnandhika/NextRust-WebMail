"use client";

import { useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { createDomainAction } from "@/lib/actions/domains";

export default function CreateDomainPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    const res = await createDomainAction(formData);
    if (res?.error) {
      setError(res.error);
      setLoading(false);
    }
  }

  return (
    <AdminShell activeMenu="domains">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Admin Console", href: "/admin/mail/domains" },
              { label: "Domain & DNS", href: "/admin/mail/domains" },
              { label: "Tambah Domain" },
            ],
            title: "Tambah Domain Mail Server",
            description:
              "Sistem otomatis membuat kunci DKIM RSA-2048 dan record DNS standar (A, MX, SPF, DKIM, DMARC).",
            backHref: "/admin/mail/domains",
          }}
        />

        <form
          action={handleSubmit}
          className="glass-panel w-full space-y-4 rounded-2xl p-6"
        >
          {error && (
            <div className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-primary">Nama Domain</label>
            <input
              name="name"
              required
              placeholder="contoh.com"
              className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-primary">
              Mail Host (Opsional)
            </label>
            <input
              name="mailHost"
              placeholder="mail.contoh.com"
              className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-primary">
              IP Publik VPS Mail Server
            </label>
            <input
              name="mailServerIp"
              placeholder="203.0.113.10"
              className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Menyimpan..." : "Buat Domain & Generate DKIM"}
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
