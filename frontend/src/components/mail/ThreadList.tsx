"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
  Users,
  Bell,
  Mail,
  Send,
  FileText,
  AlertOctagon,
  Clock,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ThreadListModel, ThreadListParams } from "@/lib/models/ThreadModel";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginationBar } from "@/components/ui/PaginationBar";
import {
  bulkUpdateThreadFlagsAction,
  updateThreadFlagsAction,
} from "@/lib/actions/thread";

interface ThreadListProps {
  model: ThreadListModel | ThreadListParams;
}

const INBOX_TABS = [
  { id: "primary", label: "Utama", icon: Inbox },
  { id: "social", label: "Sosial", icon: Users },
  { id: "updates", label: "Pembaruan", icon: Bell },
];

function FolderIcon({ slug, className }: { slug: string; className: string }) {
  switch (slug) {
    case "outbox":
      return <Clock className={className} strokeWidth={1.75} />;
    case "sent":
      return <Send className={className} strokeWidth={1.75} />;
    case "drafts":
      return <FileText className={className} strokeWidth={1.75} />;
    case "spam":
      return <AlertOctagon className={className} strokeWidth={1.75} />;
    case "trash":
      return <Trash2 className={className} strokeWidth={1.75} />;
    case "starred":
      return <Star className={className} strokeWidth={1.75} />;
    default:
      return <Inbox className={className} strokeWidth={1.75} />;
  }
}

function getFolderIconType(slug: string) {
  switch (slug) {
    case "outbox":
      return Clock;
    case "sent":
      return Send;
    case "drafts":
      return FileText;
    case "spam":
      return AlertOctagon;
    case "trash":
      return Trash2;
    case "starred":
      return Star;
    default:
      return Inbox;
  }
}

export function ThreadList({ model }: ThreadListProps) {
  const vm = useMemo(
    () => (model instanceof ThreadListModel ? model : new ThreadListModel(model)),
    [model],
  );
  const router = useRouter();
  const [query, setQuery] = useState(vm.searchQuery);
  const [filterMode, setFilterMode] = useState<"all" | "unread" | "starred">("all");
  const [categoryTab, setCategoryTab] = useState("primary");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleServerSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (filterMode !== "all") params.set("filter", filterMode);
    const qs = params.toString();
    router.push(qs ? `/${vm.folderSlug}?${qs}` : `/${vm.folderSlug}`);
  };

  const handleBulk = async (opts: { markRead?: boolean; moveToFolderSlug?: string }) => {
    await bulkUpdateThreadFlagsAction({
      threadIds: selectedIds,
      markRead: opts.markRead,
      moveToFolderSlug: opts.moveToFolderSlug,
    });
    setSelectedIds([]);
  };

  const isInbox = vm.folderSlug === "inbox";
  const supportsUnreadFilter = vm.folderSlug === "inbox" || vm.folderSlug === "starred";

  const unreadCount = vm.items.filter((i) => i.unreadCount > 0).length;
  const starredCount = vm.items.filter((i) => i.isStarred).length;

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

  const filterChips = [
    { id: "all" as const, label: "Semua", count: vm.items.length, icon: getFolderIconType(vm.folderSlug) },
    ...(supportsUnreadFilter
      ? [{ id: "unread" as const, label: "Belum Dibaca", count: unreadCount, icon: Mail }]
      : []),
    { id: "starred" as const, label: "Berbintang", count: starredCount, icon: Star },
  ];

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
            className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-surface text-secondary hover:bg-elevated hover:text-primary active:scale-95"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        }
      />

      {/* Search & Segmented Filter Control */}
      <form
        onSubmit={handleServerSearch}
        className="flex w-full flex-wrap items-center justify-between gap-3"
      >
        <div className="flex min-w-[260px] max-w-md flex-1 items-center rounded-xl border border-subtle bg-surface px-3.5 py-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
          <Search className="mr-2.5 h-4 w-4 text-secondary" strokeWidth={1.75} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari subjek, pengirim, atau isi pesan (Enter)..."
            className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
          />
        </div>

        <div className="glass-panel inline-flex items-center gap-1 rounded-xl p-1">
          {filterChips.map((chip) => {
            const Icon = chip.icon;
            const active = filterMode === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilterMode(chip.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                  active
                    ? "glass-active text-accent"
                    : "border border-transparent text-secondary hover:bg-elevated/70 hover:text-primary"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? "text-accent" : ""}`} strokeWidth={1.75} />
                <span>{chip.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                    active ? "bg-accent-soft text-accent" : "bg-muted text-secondary"
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>
      </form>

      {/* Thread Container */}
      <div className="glass-panel w-full overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between border-b border-subtle px-3 py-2">
          {isInbox ? (
            <div className="flex items-center gap-1.5">
              {INBOX_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = categoryTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryTab(tab.id)}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-200 ${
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
          ) : (
            <div className="flex items-center gap-2 px-2 py-3 text-xs font-medium text-secondary">
              <FolderIcon slug={vm.folderSlug} className="h-4 w-4" />
              <span>Daftar {vm.folderTitle}</span>
            </div>
          )}

          <div className="flex items-center gap-1 py-2">
            <button
              type="button"
              onClick={toggleSelectAll}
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
            {selectedIds.length > 0 && (
              <>
                <span className="px-1.5 text-xs font-medium text-accent">
                  {selectedIds.length}
                </span>
                <button
                  type="button"
                  onClick={() => handleBulk({ markRead: true })}
                  title="Tandai sudah dibaca"
                  aria-label="Tandai sudah dibaca"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
                >
                  <MailOpen className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => handleBulk({ moveToFolderSlug: "sent" })}
                  title="Arsipkan"
                  aria-label="Arsipkan"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
                >
                  <Archive className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => handleBulk({ moveToFolderSlug: "trash" })}
                  title="Pindahkan ke Sampah"
                  aria-label="Pindahkan ke Sampah"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-danger hover:bg-danger-soft active:scale-95"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </>
            )}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 p-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
              <FolderIcon slug={vm.folderSlug} className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-primary">
                Tidak ada email di {vm.folderTitle}
              </p>
              <p className="mt-1 max-w-xs text-xs text-secondary">
                Pesan yang sesuai dengan folder ini akan tampil secara otomatis.
              </p>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-subtle">
            {visible.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <li
                  key={item.id}
                  className={`flex w-full items-center gap-3 px-4 py-3 hover:bg-elevated/70 ${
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
                      <CheckSquare className="h-4 w-4 text-accent" strokeWidth={1.75} />
                    ) : (
                      <Square className="h-4 w-4" strokeWidth={1.75} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateThreadFlagsAction({ threadId: item.id, toggleStar: true })
                    }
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
                  <Link href={`/thread/${item.id}`} className="flex min-w-0 flex-1 items-center gap-4">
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
            })}
          </ul>
        )}

        <PaginationBar
          model={{
            page: vm.page,
            perPage: vm.perPage,
            total: vm.total,
            basePath: `/${vm.folderSlug}`,
          }}
        />
      </div>
    </div>
  );
}
