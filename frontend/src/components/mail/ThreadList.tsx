"use client";

import Link from "next/link";
import { Star, Search, RefreshCw, Inbox } from "lucide-react";
import { useMemo, useState } from "react";
import { ThreadListModel, ThreadListParams } from "@/lib/models/ThreadModel";

interface ThreadListProps {
  model: ThreadListModel | ThreadListParams;
}

export function ThreadList({ model }: ThreadListProps) {
  const vm = useMemo(
    () => (model instanceof ThreadListModel ? model : new ThreadListModel(model)),
    [model],
  );
  const [query, setQuery] = useState(vm.searchQuery);

  const visible = query.trim()
    ? vm.items.filter(
        (item) =>
          item.subject.toLowerCase().includes(query.toLowerCase()) ||
          item.snippet.toLowerCase().includes(query.toLowerCase()),
      )
    : vm.items;

  return (
    <div className="w-full space-y-5">
      <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-xl border border-subtle bg-surface px-5 py-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold">{vm.folderTitle}</h1>
          <p className="text-xs text-secondary">{vm.total} percakapan</p>
        </div>

        <div className="flex w-full max-w-md items-center gap-2">
          <div className="flex flex-1 items-center rounded-lg border border-subtle bg-elevated px-3 py-2">
            <Search className="mr-2 h-4 w-4 text-secondary" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari subjek atau isi email..."
              className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
            />
          </div>
          <Link
            href={`/${vm.folderSlug}`}
            className="rounded-lg border border-subtle bg-elevated p-2.5 text-secondary transition hover:bg-muted hover:text-primary"
            title="Muat ulang"
          >
            <RefreshCw className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-subtle bg-surface shadow-sm">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-14 text-center">
            <Inbox className="h-10 w-10 text-secondary opacity-40" />
            <p className="text-sm font-medium text-primary">
              Tidak ada email di {vm.folderTitle}
            </p>
            <p className="text-xs text-secondary">
              Email masuk atau terkirim akan muncul di daftar ini.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-subtle">
            {visible.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/thread/${item.id}`}
                  className={`flex w-full items-center gap-4 px-5 py-3.5 transition hover:bg-elevated ${
                    item.unreadCount > 0 ? "font-semibold" : ""
                  }`}
                >
                  <Star
                    className={`h-4 w-4 shrink-0 ${
                      item.isStarred ? "fill-warning text-warning" : "text-secondary opacity-40"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm text-primary">
                        {item.subject || "(Tanpa Subjek)"}
                      </span>
                      {item.messageCount > 1 && (
                        <span className="rounded bg-elevated px-1.5 py-0.5 text-xs text-secondary">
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
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
