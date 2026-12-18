"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Trash2,
  Mail,
  Archive,
  AlertOctagon,
  ShieldCheck,
  Printer,
} from "lucide-react";
import { ThreadDetailData } from "@/lib/queries/thread";
import { ThreadMessageCard } from "@/components/mail/ThreadMessageCard";
import { ThreadReplyComposer } from "@/components/mail/ThreadReplyComposer";
import { updateThreadFlagsAction } from "@/lib/actions/thread";

interface ThreadViewProps {
  model: ThreadDetailData;
  mailboxId: string;
}

export function ThreadView({ model, mailboxId }: ThreadViewProps) {
  const router = useRouter();
  const [replyMode, setReplyMode] = useState<"reply" | "forward" | null>(null);

  return (
    <div className="glass-panel flex w-full flex-1 flex-col rounded-none border-x-0 border-t-0 shadow-none">
      {/* Gmail Top Action Bar */}
      <div className="flex flex-nowrap items-center justify-between gap-2 overflow-x-auto border-b border-subtle px-3 py-2 sm:px-4">
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={() => router.push("/mail/folders/inbox")}
            title="Kembali"
            aria-label="Kembali"
            className="flex h-9 w-9 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() =>
              updateThreadFlagsAction({ threadId: model.id, moveToFolderSlug: "archive" })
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
            onClick={() => updateThreadFlagsAction({ threadId: model.id, markUnread: true })}
            title="Tandai belum dibaca"
            className="flex h-9 w-9 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            <Mail className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <span
          title="Pengirim terverifikasi"
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-success-soft px-2 py-1 text-[11px] font-medium text-success sm:px-2.5"
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span className="hidden sm:inline">Pengirim Terverifikasi</span>
        </span>
      </div>

      {/* Gmail Subject & Label Bar */}
      <div className="flex flex-nowrap items-start justify-between gap-3 px-4 pb-2 pt-4 sm:px-6 sm:pt-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2 pl-0 sm:gap-2.5 sm:pl-[52px]">
          <h1 className="text-lg font-semibold leading-snug text-primary sm:text-xl">
            {model.subject || "(Tanpa Subjek)"}
          </h1>
          <span className="shrink-0 rounded-md bg-elevated px-2 py-0.5 text-[11px] font-medium text-secondary">
            Kotak Masuk
          </span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          title="Cetak semua"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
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

      <ThreadReplyComposer
        model={model}
        mailboxId={mailboxId}
        replyMode={replyMode}
        onReplyModeChange={setReplyMode}
      />
    </div>
  );
}
