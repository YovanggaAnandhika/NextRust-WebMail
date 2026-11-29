"use client";

import { AlertOctagon, Archive, Mail, MailOpen, Star, Trash2 } from "lucide-react";

interface BulkActionOpts {
  markRead?: boolean;
  markUnread?: boolean;
  toggleStar?: boolean;
  moveToFolderSlug?: string;
}

interface ThreadBulkToolbarProps {
  selectedCount: number;
  onAction: (opts: BulkActionOpts) => void;
}

export function ThreadBulkToolbar({ selectedCount, onAction }: ThreadBulkToolbarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="ml-1 flex items-center gap-1 border-l border-subtle pl-2">
      <span className="px-1 text-xs font-semibold text-accent">{selectedCount}</span>
      <button
        type="button"
        onClick={() => onAction({ markRead: true })}
        title="Tandai sudah dibaca"
        className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
      >
        <MailOpen className="h-4 w-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        onClick={() => onAction({ markUnread: true })}
        title="Tandai belum dibaca"
        className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
      >
        <Mail className="h-4 w-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        onClick={() => onAction({ toggleStar: true })}
        title="Beri/hapus bintang"
        className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
      >
        <Star className="h-4 w-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        onClick={() => onAction({ moveToFolderSlug: "archive" })}
        title="Arsipkan"
        className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
      >
        <Archive className="h-4 w-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        onClick={() => onAction({ moveToFolderSlug: "spam" })}
        title="Laporkan spam"
        className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
      >
        <AlertOctagon className="h-4 w-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        onClick={() => onAction({ moveToFolderSlug: "trash" })}
        title="Pindahkan ke Sampah"
        className="flex h-8 w-8 items-center justify-center rounded-full text-danger hover:bg-danger-soft"
      >
        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}
