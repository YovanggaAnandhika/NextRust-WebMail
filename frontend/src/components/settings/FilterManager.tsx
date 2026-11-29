"use client";

import { useState } from "react";
import { Filter, Plus, Trash2 } from "lucide-react";
import { FilterRuleData } from "@/lib/queries/settings";
import { createFilterRuleAction, deleteFilterRuleAction } from "@/lib/actions/settings";

interface FilterManagerProps {
  mailboxId: string;
  initialRules: FilterRuleData[];
}

export function FilterManager({ mailboxId, initialRules }: FilterManagerProps) {
  const [name, setName] = useState("");
  const [fieldName, setFieldName] = useState<"from" | "subject">("from");
  const [matchValue, setMatchValue] = useState("");
  const [actionType, setActionType] = useState<"archive" | "mark_spam" | "delete" | "move_to_folder">("archive");
  const [targetValue, setTargetValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !matchValue.trim()) return;
    setSaving(true);
    setError(null);
    const res = await createFilterRuleAction({
      mailboxId,
      name: name.trim(),
      fieldName,
      operator: "contains",
      matchValue: matchValue.trim(),
      actionType,
      targetValue: actionType === "move_to_folder" ? targetValue.trim() : "",
    });
    setSaving(false);
    if (res.error) setError(res.error);
    else {
      setName("");
      setMatchValue("");
      setTargetValue("");
    }
  };

  return (
    <div className="divide-y divide-subtle">
      <div className="px-6 py-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
          <Filter className="h-4 w-4 text-accent" strokeWidth={1.75} />
          <span>Buat Aturan Filter Masuk (Sieve)</span>
        </div>

        <form onSubmit={handleSubmit} className="max-w-3xl space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama aturan (mis. Filter Bank)"
              className="rounded-xl border border-subtle bg-elevated px-3.5 py-2 text-sm text-primary outline-none focus:border-accent"
            />
            <input
              type="text"
              value={matchValue}
              onChange={(e) => setMatchValue(e.target.value)}
              placeholder="Kata kunci mengandung (mis. @bca.co.id)"
              className="rounded-xl border border-subtle bg-elevated px-3.5 py-2 text-sm text-primary outline-none focus:border-accent"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-secondary">Cocokkan pada:</span>
              {(["from", "subject"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFieldName(f)}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    fieldName === f ? "bg-accent text-accent-foreground" : "bg-elevated text-secondary"
                  }`}
                >
                  {f === "from" ? "Pengirim" : "Subjek"}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-secondary">Tindakan:</span>
              {(
                [
                  { id: "archive", label: "Arsipkan" },
                  { id: "mark_spam", label: "Tandai Spam" },
                  { id: "delete", label: "Hapus" },
                  { id: "move_to_folder", label: "Pindah ke Label" },
                ] as const
              ).map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setActionType(act.id)}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    actionType === act.id
                      ? "bg-accent text-accent-foreground"
                      : "bg-elevated text-secondary"
                  }`}
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>

          {actionType === "move_to_folder" && (
            <input
              type="text"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder="Slug label tujuan (mis. bank)"
              className="w-full max-w-xs rounded-xl border border-subtle bg-elevated px-3.5 py-2 text-sm text-primary outline-none focus:border-accent"
            />
          )}

          {error && <p className="text-xs text-danger">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground shadow-sm hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            {saving ? "Menyimpan..." : "Tambah Aturan"}
          </button>
        </form>
      </div>

      <div className="divide-y divide-subtle">
        {initialRules.length === 0 ? (
          <p className="px-6 py-5 text-sm text-secondary">Belum ada aturan filter otomatis.</p>
        ) : (
          initialRules.map((rule) => (
            <div key={rule.id} className="flex items-center justify-between gap-4 px-6 py-4">
              <div>
                <p className="text-sm font-medium text-primary">{rule.name}</p>
                <p className="text-xs text-secondary">
                  Jika <span className="font-mono">{rule.fieldName}</span> mengandung{" "}
                  <span className="font-mono text-primary">&ldquo;{rule.matchValue}&rdquo;</span>{" "}
                  &rarr; {rule.actionType}
                  {rule.targetValue ? ` (${rule.targetValue})` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => deleteFilterRuleAction(mailboxId, rule.id)}
                title="Hapus aturan"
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
