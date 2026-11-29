"use client";

import { useState } from "react";
import { Lock, Plus } from "lucide-react";
import { saveCertificateAction } from "@/lib/actions/adminOps";

export function CertificateForm() {
  const [commonName, setCommonName] = useState("");
  const [certPem, setCertPem] = useState("");
  const [keyPem, setKeyPem] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await saveCertificateAction({ commonName, certPem, keyPem });
    setSaving(false);
    if (res.error) setError(res.error);
    else {
      setCommonName("");
      setCertPem("");
      setKeyPem("");
    }
  };

  return (
    <div className="px-6 py-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
        <Lock className="h-4 w-4 text-accent" strokeWidth={1.75} />
        <span>Pasang Sertifikat SSL/TLS Baru</span>
      </div>
      <form onSubmit={handleSubmit} className="max-w-3xl space-y-3">
        <input
          type="text"
          value={commonName}
          onChange={(e) => setCommonName(e.target.value)}
          placeholder="Common Name (mis. mail.dkaapis.com)"
          className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2 text-sm text-primary outline-none focus:border-accent"
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <textarea
            rows={4}
            value={certPem}
            onChange={(e) => setCertPem(e.target.value)}
            placeholder="-----BEGIN CERTIFICATE-----"
            className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2 font-mono text-xs text-primary outline-none focus:border-accent"
          />
          <textarea
            rows={4}
            value={keyPem}
            onChange={(e) => setKeyPem(e.target.value)}
            placeholder="-----BEGIN PRIVATE KEY-----"
            className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2 font-mono text-xs text-primary outline-none focus:border-accent"
          />
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground shadow-sm hover:opacity-90 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          {saving ? "Menyimpan..." : "Aktifkan Sertifikat"}
        </button>
      </form>
    </div>
  );
}
