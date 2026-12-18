"use client";

import { useState } from "react";
import { Forward, Reply, ReplyAll, Send, Trash2, X } from "lucide-react";
import { RichMailEditor } from "@/components/mail/RichMailEditor";
import { sendMailAction } from "@/lib/actions/mail";
import type { ThreadDetailData } from "@/lib/queries/thread";

interface ThreadReplyComposerProps {
  model: ThreadDetailData;
  mailboxId: string;
  replyMode: "reply" | "forward" | null;
  onReplyModeChange: (mode: "reply" | "forward" | null) => void;
}

export function ThreadReplyComposer({
  model,
  mailboxId,
  replyMode,
  onReplyModeChange,
}: ThreadReplyComposerProps) {
  const [replyBodyHtml, setReplyBodyHtml] = useState("");
  const [replyBodyText, setReplyBodyText] = useState("");
  const [forwardTo, setForwardTo] = useState("");
  const [sending, setSending] = useState(false);
  const firstSender = model.messages[0]?.recipients.find((r) => r.recipientType === "from");

  const handleSendInline = async (e: React.FormEvent) => {
    e.preventDefault();
    const target =
      replyMode === "forward"
        ? forwardTo.split(",").map((s) => s.trim()).filter(Boolean)
        : firstSender
          ? [firstSender.emailAddress]
          : [];
    if (target.length === 0 || !replyBodyText.trim()) return;

    setSending(true);
    await sendMailAction({
      mailboxId,
      toAddresses: target,
      ccAddresses: [],
      subject: replyMode === "forward" ? `Fwd: ${model.subject}` : `Re: ${model.subject}`,
      bodyText: replyBodyText,
      bodyHtml: replyBodyHtml,
      inReplyTo: model.messages[model.messages.length - 1]?.rfcMessageId,
    });
    setSending(false);
    setReplyBodyHtml("");
    setReplyBodyText("");
    onReplyModeChange(null);
  };

  return (
    <div className="px-4 py-4 sm:px-6 sm:py-5 sm:pl-[76px]">
      {!replyMode ? (
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => onReplyModeChange("reply")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-subtle bg-elevated px-3.5 py-2 text-xs font-semibold text-primary hover:bg-muted active:scale-95 sm:gap-2 sm:px-5"
          >
            <Reply className="h-4 w-4" strokeWidth={1.75} />
            Balas
          </button>
          <button
            type="button"
            onClick={() => onReplyModeChange("reply")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-subtle bg-elevated px-3.5 py-2 text-xs font-semibold text-primary hover:bg-muted active:scale-95 sm:gap-2 sm:px-5"
          >
            <ReplyAll className="h-4 w-4" strokeWidth={1.75} />
            Balas Semua
          </button>
          <button
            type="button"
            onClick={() => onReplyModeChange("forward")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-subtle bg-elevated px-3.5 py-2 text-xs font-semibold text-primary hover:bg-muted active:scale-95 sm:gap-2 sm:px-5"
          >
            <Forward className="h-4 w-4" strokeWidth={1.75} />
            Teruskan
          </button>
        </div>
      ) : (
        <form onSubmit={handleSendInline} className="glass-panel w-full space-y-3 rounded-2xl p-4">
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-secondary">
              <Reply className="h-3.5 w-3.5" />
              {replyMode === "forward"
                ? `Teruskan: ${model.subject}`
                : `${firstSender?.displayName || firstSender?.emailAddress || "Pengirim"} (${firstSender?.emailAddress ?? ""})`}
            </span>
            <button
              type="button"
              onClick={() => onReplyModeChange(null)}
              title="Buang draf balasan"
              className="flex h-7 w-7 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {replyMode === "forward" && (
            <input
              type="text"
              value={forwardTo}
              onChange={(e) => setForwardTo(e.target.value)}
              placeholder="Alamat penerima tujuan (pisahkan dengan koma)..."
              className="w-full rounded-xl border border-subtle bg-elevated px-3.5 py-2 text-sm text-primary outline-none focus:border-accent"
            />
          )}

          <RichMailEditor
            placeholder="Tulis balasan Anda di sini..."
            onChange={(html, text) => {
              setReplyBodyHtml(html);
              setReplyBodyText(text);
            }}
          />

          <div className="flex items-center justify-between pt-1">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs font-semibold text-accent-foreground shadow-sm hover:opacity-90 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              {sending ? "Mengirim..." : "Kirim"}
            </button>
            <button
              type="button"
              onClick={() => onReplyModeChange(null)}
              title="Hapus draf"
              className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
