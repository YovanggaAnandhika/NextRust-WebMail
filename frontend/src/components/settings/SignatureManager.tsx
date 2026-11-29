"use client";

import { useState } from "react";
import { Plus, Trash2, CheckCircle2, FileSignature } from "lucide-react";
import { SignatureData } from "@/lib/queries/settings";
import { saveSignatureAction, deleteSignatureAction } from "@/lib/actions/settings";

interface SignatureManagerProps {
  mailboxId: string;
  initialItems: SignatureData[];
}

export function SignatureManager({ mailboxId, initialItems }: SignatureManagerProps) {
  const [name, setName] = useState("");
  const [textBody, setTextBody] = useState("");
  const [isDefault, setIsDefault] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !textBody.trim()) return;
    setSaving(true);
    setError(null);
    const html = textBody
      .split("\n")
      .map((line) => `<p>${line.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`)
      .join("");
    const res = await saveSignatureAction({
      mailboxId,
      name: name.trim(),
      htmlBody: html,
      textBody: textBody.trim(),
      isDefault,
    });
    setSaving(false);
    if (res.error) {
      setError(res.error);
    } else {
      setName("");
      setTextBody("");
    }
  };

  return (
    <div className="divide-y divide-subtle">
      <div className="px-6 py-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-primary">
          <FileSignature className="h-4 w-4 text-accent" strokeWidth={1.75} />
          <span>Tanda Tangan Email (Signature)</span>
        </div>

        <form onSubmit={handleSave} className="max-w-3xl space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama tanda tangan (mis. Resmi Kantor)"
              className="rounded-xl border border-subtle bg-elevated px-3.5 py-2 text-sm text-primary outline-none focus:border-accent"
            />
            <label className="flex items-center gap-2 text-sm text-secondary">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 rounded border-subtle accent-accent"
              />
              Jadikan tanda tangan utama (default)
            </label>
          </div>
          <textarea
            rows={4}
            value={textBody}
            onChange={(e) => setTextBody(e.target.value)}
            placeholder="Isi tanda tangan email..."
            className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-sm text-primary outline-none focus:border-accent"
          />
          {error && <p className="text-xs text-danger">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground shadow-sm hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            {saving ? "Menyimpan..." : "Simpan Tanda Tangan"}
          </button>
        </form>
      </div>

      <div className="divide-y divide-subtle">
        {initialItems.length === 0 ? (
          <p className="px-6 py-5 text-sm text-secondary">Belum ada tanda tangan tersimpan.</p>
        ) : (
          initialItems.map((sig) => (
            <div key={sig.id} className="flex items-start justify-between gap-4 px-6 py-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-primary">{sig.name}</span>
                  {sig.isDefault && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success">
                      <CheckCircle2 className="h-3 w-3" /> Default
                    </span>
                  )}
                </div>
                <p className="whitespace-pre-wrap text-xs text-secondary">{sig.textBody}</p>
              </div>
              <button
                type="button"
                onClick={() => deleteSignatureAction(mailboxId, sig.id)}
                title="Hapus tanda tangan"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-secondary hover:bg-danger-soft hover:text-danger"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
