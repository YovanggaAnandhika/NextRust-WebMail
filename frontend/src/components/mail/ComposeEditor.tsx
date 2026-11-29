"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Italic, List, ListOrdered, Send } from "lucide-react";
import { ComposeModel, ComposeModelConfig } from "@/lib/models/ComposeModel";
import { sendMailAction } from "@/lib/actions/mail";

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
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "Tulis isi email di sini..." }),
    ],
    content: "",
  });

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
      bodyText: editor?.getText() ?? "",
      bodyHtml: editor?.getHTML() ?? "",
      inReplyTo: vm.inReplyTo,
    });
    setSending(false);

    if (!res.ok) {
      setError(res.error ?? "Gagal mengirim email");
      return;
    }
    router.push("/sent");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full space-y-4 rounded-xl border border-subtle bg-surface p-6 shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-subtle pb-3">
        <h1 className="text-xl font-bold text-primary">Tulis Email Baru</h1>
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
          <div className="w-full overflow-hidden rounded-lg border border-subtle bg-app">
            <div className="flex items-center gap-1 border-b border-subtle bg-elevated px-3 py-1.5">
              <button
                type="button"
                onClick={() => editor?.chain().focus().toggleBold().run()}
                className="rounded p-1.5 text-secondary transition hover:bg-muted hover:text-primary"
                title="Bold"
              >
                <Bold className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => editor?.chain().focus().toggleItalic().run()}
                className="rounded p-1.5 text-secondary transition hover:bg-muted hover:text-primary"
                title="Italic"
              >
                <Italic className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
                className="rounded p-1.5 text-secondary transition hover:bg-muted hover:text-primary"
                title="Bullet List"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                className="rounded p-1.5 text-secondary transition hover:bg-muted hover:text-primary"
                title="Numbered List"
              >
                <ListOrdered className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3 text-sm text-primary">
              <EditorContent editor={editor} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition hover:opacity-90 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {sending ? "Mengirim..." : "Kirim Email"}
        </button>
      </div>
    </form>
  );
}
