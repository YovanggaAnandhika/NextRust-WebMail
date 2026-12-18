"use client";

import Link from "next/link";
import { CheckSquare, Square, Star } from "lucide-react";
import { ThreadSummaryData } from "@/lib/models/ThreadModel";
import { updateThreadFlagsAction } from "@/lib/actions/thread";

interface ThreadRowProps {
  item: ThreadSummaryData;
  checked: boolean;
  onToggle: (id: string) => void;
}

export function ThreadRow({ item, checked, onToggle }: ThreadRowProps) {
  return (
    <li
      className={`flex w-full items-center gap-3 px-4 py-3 hover:bg-elevated/70 ${
        item.unreadCount > 0 ? "font-semibold" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => onToggle(item.id)}
        aria-label="Pilih percakapan"
        className="shrink-0 text-secondary hover:text-primary"
      >
        {checked ? (
          <CheckSquare className="h-4 w-4 text-accent" strokeWidth={1.75} />
        ) : (
          <Square className="h-4 w-4" strokeWidth={1.75} />
        )}
      </button>

      <button
        type="button"
        onClick={() => updateThreadFlagsAction({ threadId: item.id, toggleStar: true })}
        title={item.isStarred ? "Hapus bintang" : "Beri bintang"}
        aria-label="Toggle bintang"
        className="shrink-0 rounded-full p-1 hover:bg-elevated"
      >
        <Star
          strokeWidth={1.75}
          className={`h-4 w-4 ${
            item.isStarred ? "fill-warning text-warning" : "text-secondary opacity-40"
          }`}
        />
      </button>

      <Link href={`/mail/threads/${item.id}`} className="flex min-w-0 flex-1 items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm text-primary">
              {item.subject || "(Tanpa Subjek)"}
            </span>
            {item.messageCount > 1 && (
              <span className="rounded-md bg-elevated px-1.5 py-0.5 text-xs text-secondary">
                {item.messageCount}
              </span>
            )}
          </div>
          <p className="truncate text-xs font-normal text-secondary">{item.snippet}</p>
        </div>
        <span className="shrink-0 text-xs text-secondary">
          {new Date(item.lastMessageAt).toLocaleDateString("id-ID")}
        </span>
      </Link>
    </li>
  );
}
