"use client";

import Link from "next/link";
import {
  Star,
  RefreshCw,
  Inbox,
  CheckSquare,
  Square,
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
import { ThreadBulkToolbar } from "@/components/mail/ThreadBulkToolbar";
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
        basePath: vm.routePath ?? `/mail/folders/${vm.folderSlug}`,
      }),
    [vm.page, vm.perPage, vm.total, vm.folderSlug, vm.routePath],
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

  const handleBulk = async (opts: {
    markRead?: boolean;
    markUnread?: boolean;
    toggleStar?: boolean;
    moveToFolderSlug?: string;
  }) => {
    await bulkUpdateThreadFlagsAction({
      threadIds: selectedIds,
      markRead: opts.markRead,
      markUnread: opts.markUnread,
      toggleStar: opts.toggleStar,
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
    <div className="glass-panel flex w-full flex-1 flex-col rounded-none border-x-0 border-t-0 shadow-none">
      {/* Compact Gmail Top Action Toolbar */}
      <div className="flex flex-nowrap items-center justify-between gap-2 overflow-x-auto whitespace-nowrap border-b border-subtle px-3 py-2 sm:px-4">
        <div className="flex shrink-0 items-center gap-1">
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
            href={vm.routePath ?? `/mail/folders/${vm.folderSlug}`}
            title="Muat ulang"
            aria-label="Muat ulang"
            className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
          </Link>

          <ThreadBulkToolbar selectedCount={selectedIds.length} onAction={handleBulk} />
        </div>

        <div className="flex shrink-0 flex-nowrap items-center gap-2 sm:gap-3">
          <div className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-subtle bg-elevated p-0.5">
            {filterChips.map((chip) => {
              const Icon = chip.icon;
              const active = filterMode === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFilterMode(chip.id)}
                  title={chip.label}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium sm:px-2.5 ${
                    active ? "glass-active text-accent" : "text-secondary hover:text-primary"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span className="hidden sm:inline">{chip.label}</span>
                  <span className="rounded bg-muted px-1 text-[10px] font-semibold">
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>

          {vm.total > 0 && (
            <div className="flex shrink-0 items-center gap-0.5 whitespace-nowrap text-xs text-secondary sm:gap-1">
              <span className="mr-1 hidden sm:inline">
                {pager.startItem}–{pager.endItem} dari {pager.total}
              </span>
              <span className="mr-0.5 text-[11px] sm:hidden">
                {pager.startItem}–{pager.endItem}/{pager.total}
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
        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap border-b border-subtle px-3 py-2 sm:px-4">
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
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-16 text-center">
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
