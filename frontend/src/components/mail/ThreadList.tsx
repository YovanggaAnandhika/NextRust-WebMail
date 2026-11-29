"use client";

import Link from "next/link";
import {
  Star,
  Search,
  RefreshCw,
  Inbox,
  CheckSquare,
  Square,
  MailOpen,
  Archive,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ThreadListModel, ThreadListParams } from "@/lib/models/ThreadModel";
import { PageHeader } from "@/components/ui/PageHeader";

interface ThreadListProps {
  model: ThreadListModel | ThreadListParams;
}

const CATEGORY_TABS = [
  { id: "primary", label: "Utama" },
  { id: "social", label: "Sosial" },
  { id: "updates", label: "Pembaruan" },
];

export function ThreadList({ model }: ThreadListProps) {
  const vm = useMemo(
    () => (model instanceof ThreadListModel ? model : new ThreadListModel(model)),
    [model],
  );
  const [query, setQuery] = useState(vm.searchQuery);
  const [filterMode, setFilterMode] = useState<"all" | "unread" | "starred">("all");
  const [categoryTab, setCategoryTab] = useState("primary");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const visible = vm.items.filter((item) => {
    if (filterMode === "unread" && item.unreadCount === 0) return false;
    if (filterMode === "starred" && !item.isStarred) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return item.subject.toLowerCase().includes(q) || item.snippet.toLowerCase().includes(q);
  });

  const allSelected = visible.length > 0 && selectedIds.length === visible.length;

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : visible.map((v) => v.id));
  };

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="w-full space-y-4">
      <PageHeader
        model={{
          breadcrumbs: [
            { label: "Webmail", href: "/inbox" },
            { label: vm.folderTitle },
          ],
          title: vm.folderTitle,
          description: `${vm.total} percakapan • Sinkronisasi gRPC & IMAP aktif`,
          backHref: "/inbox",
        }}
        actions={
          <Link
            href={`/${vm.folderSlug}`}
            title="Muat ulang"
            aria-label="Muat ulang"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-surface text-secondary transition hover:bg-elevated hover:text-primary"
          >
            <RefreshCw className="h-4 w-4" />
          </Link>
        }
      />

      {/* Flat Search & Filter Chips Toolbar */}
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-[240px] max-w-md flex-1 items-center rounded-xl border border-subtle bg-surface px-3.5 py-2">
          <Search className="mr-2 h-4 w-4 text-secondary" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari subjek, pengirim, atau isi pesan..."
            className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: "Semua" },
            { id: "unread", label: "Belum Dibaca" },
            { id: "starred", label: "Berbintang" },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilterMode(chip.id as "all" | "unread" | "starred")}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                filterMode === chip.id
                  ? "bg-accent text-accent-foreground"
                  : "border border-subtle bg-surface text-secondary hover:bg-elevated hover:text-primary"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Gmail-Style Category Tabs & List */}
      <div className="w-full overflow-hidden rounded-xl border border-subtle bg-surface">
        <div className="flex flex-wrap items-center justify-between border-b border-subtle px-4">
          <div className="flex items-center gap-1">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryTab(tab.id)}
                className={`border-b-2 px-4 py-3 text-xs font-semibold transition ${
                  categoryTab === tab.id
                    ? "border-accent text-accent"
                    : "border-transparent text-secondary hover:text-primary"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 py-2">
            <button
              type="button"
              onClick={toggleSelectAll}
              title="Pilih Semua"
              aria-label="Pilih Semua"
              className="flex h-8 w-8 items-center justify-center rounded-full text-secondary transition hover:bg-elevated hover:text-primary"
            >
              {allSelected ? (
                <CheckSquare className="h-4 w-4 text-accent" />
              ) : (
                <Square className="h-4 w-4" />
              )}
            </button>
            {selectedIds.length > 0 && (
              <>
                <span className="px-1.5 text-xs font-medium text-accent">
                  {selectedIds.length}
                </span>
                <button
                  type="button"
                  title="Tandai sudah dibaca"
                  aria-label="Tandai sudah dibaca"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-secondary transition hover:bg-elevated hover:text-primary"
                >
                  <MailOpen className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Arsipkan"
                  aria-label="Arsipkan"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-secondary transition hover:bg-elevated hover:text-primary"
                >
                  <Archive className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Pindahkan ke Sampah"
                  aria-label="Pindahkan ke Sampah"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-danger transition hover:bg-danger-soft"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-14 text-center">
            <Inbox className="h-10 w-10 text-secondary opacity-40" />
            <p className="text-sm font-medium text-primary">
              Tidak ada email di {vm.folderTitle}
            </p>
            <p className="text-xs text-secondary">
              Coba ubah filter pencarian atau tulis email baru.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-subtle">
            {visible.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <li
                  key={item.id}
                  className={`flex w-full items-center gap-3 px-4 py-3 transition hover:bg-elevated ${
                    item.unreadCount > 0 ? "font-semibold" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-label="Pilih percakapan"
                    className="shrink-0 text-secondary hover:text-primary"
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 text-accent" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                  <Star
                    className={`h-4 w-4 shrink-0 ${
                      item.isStarred ? "fill-warning text-warning" : "text-secondary opacity-40"
                    }`}
                  />
                  <Link href={`/thread/${item.id}`} className="flex min-w-0 flex-1 items-center gap-4">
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
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
