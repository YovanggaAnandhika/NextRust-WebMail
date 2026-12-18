"use client";

import { useState } from "react";
import { MailShell } from "@/components/layout/MailShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { createContactAction } from "@/lib/actions/contacts";

export default function CreateContactPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    const res = await createContactAction(formData);
    if (res?.error) {
      setError(res.error);
      setLoading(false);
    }
  }

  return (
    <MailShell activeFolder="contacts">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Webmail", href: "/mail/folders/inbox" },
              { label: "Kontak", href: "/mail/contacts" },
              { label: "Tambah Kontak" },
            ],
            title: "Tambah Kontak Baru",
            description: "Simpan alamat email ke buku alamat pribadi Anda.",
            backHref: "/mail/contacts",
          }}
        />

        <form action={handleSubmit} className="glass-panel w-full space-y-4 rounded-2xl p-6">
          {error && (
            <div className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-secondary">Nama Lengkap</label>
              <input
                name="fullName"
                required
                placeholder="Budi Santoso"
                className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-secondary">Alamat Email</label>
              <input
                name="emailAddress"
                type="email"
                required
                placeholder="budi@contoh.com"
                className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-secondary">
                Telepon (Opsional)
              </label>
              <input
                name="phone"
                placeholder="+62 812..."
                className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-secondary">
                Perusahaan (Opsional)
              </label>
              <input
                name="company"
                placeholder="PT Contoh Jaya"
                className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground shadow-sm hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Menyimpan..." : "Simpan Kontak"}
            </button>
          </div>
        </form>
      </div>
    </MailShell>
  );
}
