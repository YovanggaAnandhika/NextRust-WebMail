"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Send } from "lucide-react";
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
      className="w-full space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <h1 className="text-xl font-bold">Tulis Email Baru</h1>
      {error && (
        <div className="rounded-lg bg-rose-50 px-4 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">Dari</label>
          <input
            type="text"
            value={vm.fromAddress}
            disabled
            className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">
            Kepada (pisahkan dengan koma)
          </label>
          <input
            type="text"
            value={toText}
            onChange={(e) => setToText(e.target.value)}
            placeholder="penerima@contoh.com"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">CC</label>
          <input
            type="text"
            value={ccText}
            onChange={(e) => setCcText(e.target.value)}
            placeholder="cc@contoh.com (opsional)"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">Subjek</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subjek email"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">Pesan</label>
          <div className="min-h-[240px] w-full rounded-lg border border-slate-300 p-3 text-sm dark:border-slate-700 dark:bg-slate-950">
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {sending ? "Mengirim..." : "Kirim Email"}
        </button>
      </div>
    </form>
  );
}
