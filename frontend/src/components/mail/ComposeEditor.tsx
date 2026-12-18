"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { ComposeModel, ComposeModelConfig } from "@/lib/models/ComposeModel";
import { sendMailAction } from "@/lib/actions/mail";
import { RichMailEditor } from "@/components/mail/RichMailEditor";
import { AttachmentDropzone } from "@/components/mail/AttachmentDropzone";

interface ComposeEditorProps {
  model: ComposeModel | ComposeModelConfig;
}

export function ComposeEditor({ model }: ComposeEditorProps) {
  const vm = useMemo(
    () => (model instanceof ComposeModel ? model : new ComposeModel(model)),
    [model],
  );
  const router = useRouter();
  const [toText, setToText] = useState(vm.toAddresses.join(", "));
  const [ccText, setCcText] = useState("");
  const [subject, setSubject] = useState(vm.subject);
  const [bodyHtml, setBodyHtml] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const toAddresses = toText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const ccAddresses = ccText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const validationError = vm.validateInput(toAddresses, subject);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSending(true);
    setError(null);
    const res = await sendMailAction({
      mailboxId: vm.mailboxId,
      toAddresses,
      ccAddresses,
      subject,
      bodyText,
      bodyHtml,
      inReplyTo: vm.inReplyTo,
    });
    setSending(false);

    if (!res.ok) {
      setError(res.error ?? "Gagal mengirim email");
      return;
    }
    router.push("/mail/folders/sent");
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel w-full space-y-4 rounded-2xl p-6">
      <div className="flex items-center justify-between border-b border-subtle pb-3">
        <h2 className="text-base font-bold text-primary">Komposisi Pesan</h2>
        <span className="text-xs text-secondary">Enkripsi At-Rest AES-256-GCM</span>
      </div>

      {error && (
        <div className="rounded-lg bg-danger-soft px-4 py-2.5 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-secondary">Dari</label>
          <input
            type="text"
            value={vm.fromAddress}
            disabled
            className="w-full rounded-lg border border-subtle bg-elevated px-3 py-2 text-sm text-secondary"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-secondary">
              Kepada (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={toText}
              onChange={(e) => setToText(e.target.value)}
              placeholder="penerima@contoh.com"
              className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-secondary">CC</label>
            <input
              type="text"
              value={ccText}
              onChange={(e) => setCcText(e.target.value)}
              placeholder="cc@contoh.com (opsional)"
              className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-secondary">Subjek</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subjek email"
            className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-secondary">Pesan</label>
          <RichMailEditor
            onChange={(html, text) => {
              setBodyHtml(html);
              setBodyText(text);
            }}
          />
        </div>

        <AttachmentDropzone mailboxId={vm.mailboxId} />
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-sm transition hover:opacity-90 disabled:opacity-50"
        >
          <Send className="h-4 w-4" strokeWidth={1.75} />
          {sending ? "Mengirim..." : "Kirim Email"}
        </button>
      </div>
    </form>
  );
}
