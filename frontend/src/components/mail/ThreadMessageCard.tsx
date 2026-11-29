"use client";

import { useState } from "react";
import { ChevronDown, Reply } from "lucide-react";
import { ThreadMessageItem } from "@/lib/queries/thread";

interface ThreadMessageCardProps {
  msg: ThreadMessageItem;
  onQuickReply: () => void;
}

export function ThreadMessageCard({ msg, onQuickReply }: ThreadMessageCardProps) {
  const [expanded, setExpanded] = useState(false);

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

  return (
    <article className="glass-panel w-full rounded-2xl p-6">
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
              onClick={() => setExpanded((prev) => !prev)}
              className="mt-0.5 inline-flex items-center gap-1 text-xs text-secondary hover:text-primary"
            >
              <span>kepada saya</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`}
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
                  <strong className="text-primary">Keamanan:</strong> Enkripsi standar (TLS +
                  AES-256-GCM)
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
            onClick={onQuickReply}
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
}
