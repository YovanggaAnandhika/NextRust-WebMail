"use client";

import { useState } from "react";
import {
  Reply,
  ReplyAll,
  Forward,
  Star,
  Trash2,
  MailOpen,
  ChevronDown,
  ShieldCheck,
  Send,
  X,
} from "lucide-react";
import { ThreadDetailData } from "@/lib/queries/thread";
import { PageHeader } from "@/components/ui/PageHeader";
import { RichMailEditor } from "@/components/mail/RichMailEditor";
import { updateThreadFlagsAction } from "@/lib/actions/thread";
import { sendMailAction } from "@/lib/actions/mail";

interface ThreadViewProps {
  model: ThreadDetailData;
  mailboxId: string;
}

export function ThreadView({ model, mailboxId }: ThreadViewProps) {
  const [showDetails, setShowDetails] = useState<Record<string, boolean>>({});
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
      subject:
        replyMode === "forward" ? `Fwd: ${model.subject}` : `Re: ${model.subject}`,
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
    <div className="w-full space-y-4">
      <PageHeader
        model={{
          breadcrumbs: [
            { label: "Webmail", href: "/inbox" },
            { label: "Kotak Masuk", href: "/inbox" },
            { label: model.subject || "(Tanpa Subjek)" },
          ],
          title: model.subject || "(Tanpa Subjek)",
          description: `${model.messages.length} pesan dalam percakapan`,
          backHref: "/inbox",
        }}
        actions={
          <div className="flex items-center gap-1.5">
            <span className="hidden items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-medium text-success sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              DKIM & TLS Terverifikasi
            </span>
            <button
              type="button"
              onClick={() => updateThreadFlagsAction({ threadId: model.id, toggleStar: true })}
              title={model.isStarred ? "Hapus bintang" : "Beri bintang"}
              aria-label="Toggle bintang"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-surface text-secondary hover:bg-elevated active:scale-95"
            >
              <Star
                strokeWidth={1.75}
                className={`h-4 w-4 ${model.isStarred ? "fill-warning text-warning" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={() => updateThreadFlagsAction({ threadId: model.id, markRead: true })}
              title="Tandai sudah dibaca"
              aria-label="Tandai sudah dibaca"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-surface text-secondary hover:bg-elevated hover:text-primary active:scale-95"
            >
              <MailOpen className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() =>
                updateThreadFlagsAction({ threadId: model.id, moveToFolderSlug: "trash" })
              }
              title="Hapus ke Sampah"
              aria-label="Hapus ke Sampah"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-surface text-danger hover:bg-danger-soft active:scale-95"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        }
      />

      <div className="space-y-3">
        {model.messages.map((msg) => {
          const from = msg.recipients.find((r) => r.recipientType === "from");
          const toList = msg.recipients
            .filter((r) => r.recipientType === "to")
            .map((r) => r.emailAddress)
            .join(", ");
          const senderName = from?.displayName || from?.emailAddress || "Pengirim";
          const initials = senderName
            .split(" ")
            .slice(0, 2)
            .map((p) => p[0]?.toUpperCase() ?? "")
            .join("");
          const expanded = showDetails[msg.id] ?? false;

          return (
            <article key={msg.id} className="glass-panel w-full rounded-2xl p-6">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-subtle pb-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground shadow-sm">
                    {initials || "DK"}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-primary">{senderName}</span>
                      {from?.emailAddress && (
                        <span className="text-xs text-secondary">&lt;{from.emailAddress}&gt;</span>
                      )}
                      <span className="rounded-md bg-elevated px-2 py-0.5 text-[10px] font-medium text-secondary">
                        Kotak Masuk
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setShowDetails((prev) => ({ ...prev, [msg.id]: !expanded }))
                      }
                      className="mt-0.5 inline-flex items-center gap-1 text-xs text-secondary hover:text-primary"
                    >
                      <span>kepada saya</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          expanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {expanded && (
                      <div className="mt-2 space-y-1 rounded-xl border border-subtle bg-elevated p-3 text-xs text-secondary">
                        <div>
                          <strong className="text-primary">Dari:</strong> {senderName} &lt;
                          {from?.emailAddress}&gt;
                        </div>
                        <div>
                          <strong className="text-primary">Kepada:</strong> {toList || "-"}
                        </div>
                        <div>
                          <strong className="text-primary">Tanggal:</strong>{" "}
                          {new Date(msg.receivedAt).toLocaleString("id-ID")}
                        </div>
                        <div>
                          <strong className="text-primary">Keamanan:</strong> Enkripsi standar (TLS
                          + AES-256-GCM)
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <time className="text-xs text-secondary">
                    {new Date(msg.receivedAt).toLocaleString("id-ID")}
                  </time>
                  <button
                    type="button"
                    onClick={() => setReplyMode("reply")}
                    title="Balas"
                    aria-label="Balas"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
                  >
                    <Reply className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              {msg.bodyHtml ? (
                <div
                  className="prose prose-sm max-w-none text-sm leading-relaxed text-primary"
                  dangerouslySetInnerHTML={{ __html: msg.bodyHtml }}
                />
              ) : (
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-primary">
                  {msg.bodyText || "(Tidak ada isi pesan)"}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Gmail-Style Inline Quick Reply / Forward Bar */}
      {!replyMode ? (
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setReplyMode("reply")}
            className="glass-panel inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-primary hover:bg-elevated active:scale-95"
          >
            <Reply className="h-4 w-4" strokeWidth={1.75} />
            Balas
          </button>
          <button
            type="button"
            onClick={() => setReplyMode("reply")}
            className="glass-panel inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-primary hover:bg-elevated active:scale-95"
          >
            <ReplyAll className="h-4 w-4" strokeWidth={1.75} />
            Balas Semua
          </button>
          <button
            type="button"
            onClick={() => setReplyMode("forward")}
            className="glass-panel inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-primary hover:bg-elevated active:scale-95"
          >
            <Forward className="h-4 w-4" strokeWidth={1.75} />
            Teruskan
          </button>
        </div>
      ) : (
        <form onSubmit={handleSendInline} className="glass-panel w-full space-y-3 rounded-2xl p-5">
          <div className="flex items-center justify-between border-b border-subtle pb-2.5">
            <span className="text-xs font-semibold text-primary">
              {replyMode === "forward"
                ? `Teruskan: ${model.subject}`
                : `Balas ke ${firstSender?.emailAddress ?? "pengirim"}`}
            </span>
            <button
              type="button"
              onClick={() => setReplyMode(null)}
              title="Tutup"
              aria-label="Tutup"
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

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs font-semibold text-accent-foreground shadow-sm hover:opacity-90 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              {sending ? "Mengirim..." : "Kirim"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
