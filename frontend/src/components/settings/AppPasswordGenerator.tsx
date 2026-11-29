"use client";

import { useState } from "react";
import { KeyRound, Plus, Copy, Check } from "lucide-react";
import { createAppPasswordAction } from "@/lib/actions/mailboxes";

interface AppPasswordGeneratorProps {
  mailboxId: string;
}

export function AppPasswordGenerator({ mailboxId }: AppPasswordGeneratorProps) {
  const [label, setLabel] = useState("");
  const [generated, setGenerated] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    setLoading(true);
    setError(null);
    const res = await createAppPasswordAction(mailboxId, label.trim());
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else if (res.plainPassword) {
      setGenerated(res.plainPassword);
      setLabel("");
    }
  };

  const handleCopy = async () => {
    if (!generated) return;
    await navigator.clipboard.writeText(generated);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full space-y-4 px-6 py-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-primary">
        <KeyRound className="h-4 w-4 text-accent" strokeWidth={1.75} />
        <span>Buat App Password Baru</span>
      </div>

      <form onSubmit={handleGenerate} className="flex max-w-2xl flex-wrap items-center gap-2.5">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Nama perangkat/aplikasi (mis. Thunderbird MacBook, Laravel App)"
          className="min-w-[240px] flex-1 rounded-xl border border-subtle bg-elevated px-3.5 py-2 text-sm text-primary outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground shadow-sm hover:opacity-90 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          {loading ? "Membuat..." : "Generate"}
        </button>
      </form>

      {error && <p className="text-xs text-danger">{error}</p>}

      {generated && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-subtle bg-success-soft px-4 py-3">
          <div>
            <p className="text-xs font-medium text-success">
              Simpan App Password ini sekarang (hanya ditampilkan satu kali):
            </p>
            <p className="mt-1 font-mono text-sm font-bold text-primary">{generated}</p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            title="Salin"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-primary shadow-sm"
          >
            {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      )}
    </div>
  );
}
