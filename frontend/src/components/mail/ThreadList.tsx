"use client";

import Link from "next/link";
import { Star, Search, RefreshCw } from "lucide-react";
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
    <div className="w-full space-y-4">
      <div className="flex w-full flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{vm.folderTitle}</h1>
          <p className="text-sm text-slate-500">{vm.total} percakapan</p>
        </div>

        <div className="flex w-full max-w-md items-center gap-2">
          <div className="flex flex-1 items-center rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <Search className="mr-2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari subjek atau isi email..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          <Link
            href={`/${vm.folderSlug}`}
            className="rounded-lg border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            title="Muat ulang"
          >
            <RefreshCw className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {visible.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada email di {vm.folderTitle}.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {visible.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/thread/${item.id}`}
                  className={`flex w-full items-center gap-4 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                    item.unreadCount > 0 ? "font-semibold" : ""
                  }`}
                >
                  <Star
                    className={`h-4 w-4 shrink-0 ${
                      item.isStarred ? "fill-amber-400 text-amber-400" : "text-slate-300"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm">{item.subject || "(Tanpa Subjek)"}</span>
                      {item.messageCount > 1 && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          {item.messageCount}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs font-normal text-slate-500">{item.snippet}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">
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
