"use client";

import { useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import LinkExt from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  Code,
  Undo2,
  Redo2,
  Eye,
  FileCode2,
  Type,
  LayoutTemplate,
} from "lucide-react";

interface RichMailEditorProps {
  placeholder?: string;
  onChange: (html: string, text: string) => void;
}

const MAIL_TEMPLATES = [
  {
    id: "normal",
    label: "Normal",
    html: "<p>Halo,</p><p>Berikut informasi terbaru terkait proyek kita.</p><p>Terima kasih,<br/>Tim DKAMAIL</p>",
  },
  {
    id: "html_notice",
    label: "Template HTML",
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
  <h2 style="margin:0 0 12px;color:#0f172a;">Pembaruan Layanan DKAMAIL</h2>
  <p style="color:#475569;line-height:1.6;">Halo Rekan, sistem mail server dan enkripsi DKIM Anda telah aktif sepenuhnya.</p>
  <a href="https://dkamail.local" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#2563eb;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Buka Webmail</a>
</div>`,
  },
];

export function RichMailEditor({
  placeholder = "Tulis pesan atau tempel template HTML...",
  onChange,
}: RichMailEditorProps) {
  const [mode, setMode] = useState<"visual" | "html" | "preview">("visual");
  const [rawHtml, setRawHtml] = useState("");

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      LinkExt.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder }),
    ],
    content: "",
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      setRawHtml(html);
      onChange(html, ed.getText());
    },
  });

  const handleRawHtmlChange = (nextHtml: string) => {
    setRawHtml(nextHtml);
    editor?.commands.setContent(nextHtml, { emitUpdate: false });
    const plain = nextHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    onChange(nextHtml, plain);
  };

  const applyTemplate = (html: string) => {
    setRawHtml(html);
    editor?.commands.setContent(html, { emitUpdate: false });
    const plain = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    onChange(html, plain);
  };

  const toolbarButtons = [
    { icon: Bold, key: "bold", title: "Bold", action: () => editor?.chain().focus().toggleBold().run() },
    { icon: Italic, key: "italic", title: "Italic", action: () => editor?.chain().focus().toggleItalic().run() },
    { icon: UnderlineIcon, key: "underline", title: "Underline", action: () => editor?.chain().focus().toggleUnderline().run() },
    { icon: Strikethrough, key: "strike", title: "Strike", action: () => editor?.chain().focus().toggleStrike().run() },
    { icon: List, key: "bulletList", title: "Bullet List", action: () => editor?.chain().focus().toggleBulletList().run() },
    { icon: ListOrdered, key: "orderedList", title: "Numbered List", action: () => editor?.chain().focus().toggleOrderedList().run() },
    { icon: Quote, key: "blockquote", title: "Quote", action: () => editor?.chain().focus().toggleBlockquote().run() },
    { icon: Code, key: "codeBlock", title: "Code Block", action: () => editor?.chain().focus().toggleCodeBlock().run() },
    { icon: Undo2, key: "undo", title: "Undo", action: () => editor?.chain().focus().undo().run() },
    { icon: Redo2, key: "redo", title: "Redo", action: () => editor?.chain().focus().redo().run() },
  ];

  return (
    <div className="w-full overflow-hidden rounded-xl border border-subtle bg-elevated">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle px-3 py-2">
        <div className="flex flex-wrap items-center gap-0.5">
          {mode === "visual" &&
            toolbarButtons.map((btn) => {
              const Icon = btn.icon;
              const active = editor?.isActive(btn.key) ?? false;
              return (
                <button
                  key={btn.title}
                  type="button"
                  onClick={btn.action}
                  title={btn.title}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    active
                      ? "bg-accent-soft text-accent"
                      : "text-secondary hover:bg-muted hover:text-primary"
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </button>
              );
            })}

          <div className="ml-1 flex items-center gap-1 border-l border-subtle pl-2">
            <LayoutTemplate className="h-3.5 w-3.5 text-secondary" />
            {MAIL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.html)}
                className="rounded-md bg-surface px-2 py-1 text-[11px] font-medium text-secondary hover:text-primary"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-subtle bg-app p-0.5">
          {[
            { id: "visual" as const, label: "Editor", icon: Type },
            { id: "html" as const, label: "HTML", icon: FileCode2 },
            { id: "preview" as const, label: "Preview", icon: Eye },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                  active ? "glass-active text-accent" : "text-secondary hover:text-primary"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {mode === "visual" && (
        <div
          onClick={() => editor?.chain().focus().run()}
          className="cursor-text bg-surface/60 p-3.5 text-sm text-primary"
        >
          <EditorContent editor={editor} />
        </div>
      )}

      {mode === "html" && (
        <textarea
          rows={9}
          value={rawHtml}
          onChange={(e) => handleRawHtmlChange(e.target.value)}
          placeholder="<h1>Halo Dunia</h1><p>Tempel HTML template di sini...</p>"
          className="w-full bg-surface/60 p-3.5 font-mono text-xs text-primary outline-none"
        />
      )}

      {mode === "preview" && (
        <div className="min-h-[220px] w-full bg-surface p-2">
          {rawHtml.trim() ? (
            <iframe
              title="Pratinjau Email HTML"
              sandbox=""
              srcDoc={`<!doctype html><html><body style="margin:0;padding:12px;font-family:system-ui,sans-serif;font-size:14px;color:#0f172a;">${rawHtml}</body></html>`}
              className="min-h-[210px] w-full rounded-lg border-0 bg-surface"
            />
          ) : (
            <p className="p-2 text-xs text-secondary">Belum ada konten untuk dipratinjau.</p>
          )}
        </div>
      )}
    </div>
  );
}
