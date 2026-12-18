"use client";

import { useState } from "react";
import { Plus, Tag, Trash2 } from "lucide-react";
import { FolderData } from "@/lib/queries/settings";
import { createFolderAction, deleteFolderAction } from "@/lib/actions/settings";

interface LabelManagerProps {
  mailboxId: string;
  initialFolders: FolderData[];
}

export function LabelManager({ mailboxId, initialFolders }: LabelManagerProps) {
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const customLabels = initialFolders.filter((f) => !f.systemRole);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError(null);
    const res = await createFolderAction(mailboxId, name.trim());
    setCreating(false);
    if (res.error) {
      setError(res.error);
    } else {
      setName("");
    }
  };

  return (
    <div className="divide-y divide-subtle">
      <div className="px-6 py-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
          <Tag className="h-4 w-4 text-accent" strokeWidth={1.75} />
          <span>Buat Label Baru</span>
        </div>
        <form onSubmit={handleCreate} className="flex max-w-2xl flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama label (mis. Bank, Tagihan, Proyek)"
            className="min-w-[240px] flex-1 rounded-xl border border-subtle bg-elevated px-3.5 py-2 text-sm text-primary outline-none focus:border-accent"
          />
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground shadow-sm hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            {creating ? "Membuat..." : "Tambah Label"}
          </button>
        </form>
        {error && <p className="mt-2 text-xs text-danger">{error}</p>}
      </div>

      <div className="divide-y divide-subtle">
        {customLabels.length === 0 ? (
          <p className="px-6 py-5 text-sm text-secondary">
            Belum ada label kustom. Buat label di atas untuk mengelompokkan email Anda.
          </p>
        ) : (
          customLabels.map((folder) => (
            <div key={folder.id} className="flex items-center justify-between gap-4 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Tag className="h-4 w-4 text-secondary" strokeWidth={1.75} />
                <div>
                  <p className="text-sm font-medium text-primary">{folder.name}</p>
                  <p className="text-xs text-secondary">/mail/labels/{folder.slug}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteFolderAction(mailboxId, folder.id)}
                title="Hapus label"
                className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-danger-soft hover:text-danger"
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
