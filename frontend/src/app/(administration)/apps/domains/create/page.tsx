"use client";

import { useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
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
        <div>
          <h1 className="text-2xl font-bold">Tambah Domain Mail Server</h1>
          <p className="text-sm text-slate-500">
            Sistem akan otomatis membuat kunci DKIM RSA-2048 dan daftar record DNS Cloudflare.
          </p>
        </div>

        <form
          action={handleSubmit}
          className="w-full space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium">Nama Domain</label>
            <input
              name="name"
              required
              placeholder="contoh.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Mail Host (Opsional)</label>
            <input
              name="mailHost"
              placeholder="mail.contoh.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">IP Publik VPS Mail Server</label>
            <input
              name="mailServerIp"
              placeholder="203.0.113.10"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Cloudflare Zone ID (Opsional)</label>
            <input
              name="cloudflareZoneId"
              placeholder="zone_id_dari_dashboard_cloudflare"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? "Menyimpan..." : "Buat Domain & Generate DKIM"}
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
