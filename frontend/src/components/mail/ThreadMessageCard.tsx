"use client";

import { useState } from "react";
import { ChevronDown, Reply, Star } from "lucide-react";
import { ThreadMessageItem } from "@/lib/queries/thread";
import { useTheme } from "@/contexts/ThemeProvider";

interface ThreadMessageCardProps {
  msg: ThreadMessageItem;
  isStarred: boolean;
  onToggleStar: () => void;
  onQuickReply: () => void;
}

export function ThreadMessageCard({
  msg,
  isStarred,
  onToggleStar,
  onQuickReply,
}: ThreadMessageCardProps) {
  const [expanded, setExpanded] = useState(false);
  const { theme } = useTheme();
  const isDark = theme === "dark";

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
    <article className="w-full border-b border-subtle px-6 py-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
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
              <div className="glass-panel mt-2 space-y-1 rounded-xl p-3 text-xs text-secondary">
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

        <div className="flex items-center gap-1.5">
          <time className="mr-1 text-xs text-secondary">
            {new Date(msg.receivedAt).toLocaleString("id-ID")}
          </time>
          <button
            type="button"
            onClick={onToggleStar}
            title={isStarred ? "Hapus bintang" : "Beri bintang"}
            aria-label="Toggle bintang"
            className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated active:scale-95"
          >
            <Star
              strokeWidth={1.75}
              className={`h-4 w-4 ${isStarred ? "fill-warning text-warning" : ""}`}
            />
          </button>
          <button
            type="button"
            onClick={onQuickReply}
            title="Balas"
            aria-label="Balas"
            className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            <Reply className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Theme-Aware Sandboxed Email Content */}
      <div className="pl-[52px]">
        {msg.bodyHtml ? (
          <iframe
            title={`Isi email ${msg.id}`}
            sandbox=""
            srcDoc={`<!doctype html><html><body style="margin:0;padding:8px 0;background:transparent;color:${isDark ? "#fafafa" : "#0f172a"};font-family:system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.6;">${msg.bodyHtml}</body></html>`}
            className="min-h-[180px] w-full border-0 bg-transparent"
          />
        ) : (
          <div className="whitespace-pre-wrap py-2 text-sm leading-relaxed text-primary">
            {msg.bodyText || "(Tidak ada isi pesan)"}
          </div>
        )}
      </div>
    </article>
  );
}
