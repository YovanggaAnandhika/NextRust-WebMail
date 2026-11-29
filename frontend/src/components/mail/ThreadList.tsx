"use client";

import Link from "next/link";
import {
  Star,
  RefreshCw,
  Inbox,
  CheckSquare,
  Square,
  MailOpen,
  Archive,
  Trash2,
  Users,
  Bell,
  Mail,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ThreadListModel, ThreadListParams } from "@/lib/models/ThreadModel";
import { PaginationModel } from "@/lib/models/PaginationModel";
import { ThreadRow } from "@/components/mail/ThreadRow";
import { FolderIcon } from "@/components/mail/FolderIcon";
import { bulkUpdateThreadFlagsAction } from "@/lib/actions/thread";

interface ThreadListProps {
  model: ThreadListModel | ThreadListParams;
}

const INBOX_TABS = [
  { id: "primary", label: "Utama", icon: Inbox },
  { id: "social", label: "Sosial", icon: Users },
  { id: "updates", label: "Pembaruan", icon: Bell },
];

export function ThreadList({ model }: ThreadListProps) {
  const vm = useMemo(
    () => (model instanceof ThreadListModel ? model : new ThreadListModel(model)),
    [model],
  );
  const pager = useMemo(
    () =>
      new PaginationModel({
        page: vm.page,
        perPage: vm.perPage,
        total: vm.total,
        basePath: `/${vm.folderSlug}`,
      }),
    [vm.page, vm.perPage, vm.total, vm.folderSlug],
  );

  const [filterMode, setFilterMode] = useState<"all" | "unread" | "starred">("all");
  const [categoryTab, setCategoryTab] = useState("primary");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const isInbox = vm.folderSlug === "inbox";
  const supportsUnreadFilter = vm.folderSlug === "inbox" || vm.folderSlug === "starred";

  const unreadCount = vm.items.filter((i) => i.unreadCount > 0).length;
  const starredCount = vm.items.filter((i) => i.isStarred).length;

  const visible = vm.items.filter((item) => {
    if (filterMode === "unread" && item.unreadCount === 0) return false;
    if (filterMode === "starred" && !item.isStarred) return false;
    if (!vm.searchQuery.trim()) return true;
    const q = vm.searchQuery.toLowerCase();
    return item.subject.toLowerCase().includes(q) || item.snippet.toLowerCase().includes(q);
  });

  const allSelected = visible.length > 0 && selectedIds.length === visible.length;

  const handleBulk = async (opts: { markRead?: boolean; moveToFolderSlug?: string }) => {
    await bulkUpdateThreadFlagsAction({
      threadIds: selectedIds,
      markRead: opts.markRead,
      moveToFolderSlug: opts.moveToFolderSlug,
    });
    setSelectedIds([]);
  };

  const filterChips = [
    { id: "all" as const, label: "Semua", count: vm.items.length, icon: Inbox },
    ...(supportsUnreadFilter
      ? [{ id: "unread" as const, label: "Belum Dibaca", count: unreadCount, icon: Mail }]
      : []),
    { id: "starred" as const, label: "Berbintang", count: starredCount, icon: Star },
  ];

  return (
    <div className="glass-panel w-full overflow-hidden rounded-none border-x-0 border-t-0 shadow-none">
      {/* Compact Gmail Top Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle px-4 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedIds(allSelected ? [] : visible.map((v) => v.id))}
            title="Pilih Semua"
            aria-label="Pilih Semua"
            className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            {allSelected ? (
              <CheckSquare className="h-4 w-4 text-accent" strokeWidth={1.75} />
            ) : (
              <Square className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>

          <Link
            href={`/${vm.folderSlug}`}
            title="Muat ulang"
            aria-label="Muat ulang"
            className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
          </Link>

          {selectedIds.length > 0 && (
            <div className="ml-1 flex items-center gap-1 border-l border-subtle pl-2">
              <span className="px-1 text-xs font-semibold text-accent">{selectedIds.length}</span>
              <button
                type="button"
                onClick={() => handleBulk({ markRead: true })}
                title="Tandai sudah dibaca"
                className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
              >
                <MailOpen className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => handleBulk({ moveToFolderSlug: "sent" })}
                title="Arsipkan"
                className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
              >
                <Archive className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => handleBulk({ moveToFolderSlug: "trash" })}
                title="Pindahkan ke Sampah"
                className="flex h-8 w-8 items-center justify-center rounded-full text-danger hover:bg-danger-soft"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-xl border border-subtle bg-elevated p-0.5">
            {filterChips.map((chip) => {
              const Icon = chip.icon;
              const active = filterMode === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFilterMode(chip.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${
                    active ? "glass-active text-accent" : "text-secondary hover:text-primary"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{chip.label}</span>
                  <span className="rounded bg-muted px-1 text-[10px] font-semibold">
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>

          {vm.total > 0 && (
            <div className="flex items-center gap-1 text-xs text-secondary">
              <span className="mr-1">
                {pager.startItem}–{pager.endItem} dari {pager.total}
              </span>
              {pager.page > 1 ? (
                <Link
                  href={pager.pageHref(pager.page - 1)}
                  title="Sebelumnya"
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-elevated hover:text-primary"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full opacity-35">
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                </span>
              )}
              {pager.page < pager.totalPages ? (
                <Link
                  href={pager.pageHref(pager.page + 1)}
                  title="Berikutnya"
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-elevated hover:text-primary"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full opacity-35">
                  <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Category Tabs (Inbox only) */}
      {isInbox && (
        <div className="flex items-center gap-1.5 border-b border-subtle px-4 py-2">
          {INBOX_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = categoryTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryTab(tab.id)}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  active
                    ? "glass-active text-accent"
                    : "border border-transparent text-secondary hover:bg-elevated/70 hover:text-primary"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 p-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
            <FolderIcon slug={vm.folderSlug} className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-primary">Tidak ada email di {vm.folderTitle}</p>
            <p className="mt-1 max-w-xs text-xs text-secondary">
              Pesan yang sesuai dengan folder ini akan tampil secara otomatis.
            </p>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-subtle">
          {visible.map((item) => (
            <ThreadRow
              key={item.id}
              item={item}
              checked={selectedIds.includes(item.id)}
              onToggle={(id) =>
                setSelectedIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                )
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}
