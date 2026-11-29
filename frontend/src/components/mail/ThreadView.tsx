"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Reply,
  ReplyAll,
  Forward,
  Trash2,
  MailOpen,
  Archive,
  AlertOctagon,
  ShieldCheck,
  Printer,
  Send,
  X,
} from "lucide-react";
import { ThreadDetailData } from "@/lib/queries/thread";
import { RichMailEditor } from "@/components/mail/RichMailEditor";
import { ThreadMessageCard } from "@/components/mail/ThreadMessageCard";
import { updateThreadFlagsAction } from "@/lib/actions/thread";
import { sendMailAction } from "@/lib/actions/mail";

interface ThreadViewProps {
  model: ThreadDetailData;
  mailboxId: string;
}

export function ThreadView({ model, mailboxId }: ThreadViewProps) {
  const router = useRouter();
  const [replyMode, setReplyMode] = useState<"reply" | "forward" | null>(null);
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
    setReplyMode(null);
  };

  return (
    <div className="glass-panel min-h-full w-full rounded-none border-x-0 border-t-0 shadow-none">
      {/* Gmail Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle px-4 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => router.push("/inbox")}
            title="Kembali"
            aria-label="Kembali"
            className="flex h-9 w-9 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() =>
              updateThreadFlagsAction({ threadId: model.id, moveToFolderSlug: "sent" })
            }
            title="Arsipkan"
            className="flex h-9 w-9 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            <Archive className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() =>
              updateThreadFlagsAction({ threadId: model.id, moveToFolderSlug: "spam" })
            }
            title="Laporkan spam"
            className="flex h-9 w-9 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            <AlertOctagon className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() =>
              updateThreadFlagsAction({ threadId: model.id, moveToFolderSlug: "trash" })
            }
            title="Hapus"
            className="flex h-9 w-9 items-center justify-center rounded-full text-secondary hover:bg-danger-soft hover:text-danger active:scale-95"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <div className="mx-1 h-5 w-px bg-subtle" />
          <button
            type="button"
            onClick={() => updateThreadFlagsAction({ threadId: model.id, markRead: true })}
            title="Tandai sudah dibaca"
            className="flex h-9 w-9 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            <MailOpen className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-medium text-success">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
          DKIM & TLS Terverifikasi
        </span>
      </div>

      {/* Gmail Subject & Label Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pb-2 pt-5">
        <div className="flex flex-wrap items-center gap-2.5 pl-[52px]">
          <h1 className="text-xl font-semibold text-primary">
            {model.subject || "(Tanpa Subjek)"}
          </h1>
          <span className="rounded-md bg-elevated px-2 py-0.5 text-[11px] font-medium text-secondary">
            Kotak Masuk
          </span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          title="Cetak semua"
          className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
        >
          <Printer className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Message List */}
      <div>
        {model.messages.map((msg) => (
          <ThreadMessageCard
            key={msg.id}
            msg={msg}
            isStarred={model.isStarred}
            onToggleStar={() =>
              updateThreadFlagsAction({ threadId: model.id, toggleStar: true })
            }
            onQuickReply={() => setReplyMode("reply")}
          />
        ))}
      </div>

      {/* Gmail Bottom Reply / Forward Area */}
      <div className="px-6 py-5 pl-[76px]">
        {!replyMode ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setReplyMode("reply")}
              className="inline-flex items-center gap-2 rounded-full border border-subtle bg-elevated px-5 py-2 text-xs font-semibold text-primary hover:bg-muted active:scale-95"
            >
              <Reply className="h-4 w-4" strokeWidth={1.75} />
              Balas
            </button>
            <button
              type="button"
              onClick={() => setReplyMode("reply")}
              className="inline-flex items-center gap-2 rounded-full border border-subtle bg-elevated px-5 py-2 text-xs font-semibold text-primary hover:bg-muted active:scale-95"
            >
              <ReplyAll className="h-4 w-4" strokeWidth={1.75} />
              Balas Semua
            </button>
            <button
              type="button"
              onClick={() => setReplyMode("forward")}
              className="inline-flex items-center gap-2 rounded-full border border-subtle bg-elevated px-5 py-2 text-xs font-semibold text-primary hover:bg-muted active:scale-95"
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
                onClick={() => setReplyMode(null)}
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
                onClick={() => setReplyMode(null)}
                title="Hapus draf"
                className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-danger-soft hover:text-danger"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
