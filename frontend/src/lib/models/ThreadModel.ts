export interface ThreadSummaryData {
  id: string;
  subject: string;
  snippet: string;
  messageCount: number;
  unreadCount: number;
  isStarred: boolean;
  lastMessageAt: string;
  senderPreview: string;
}

export interface ThreadListParams {
  folderSlug: string;
  mailboxId: string;
  items: ThreadSummaryData[];
  total: number;
  page?: number;
  perPage?: number;
  searchQuery?: string;
  routePath?: string;
}

export class ThreadListModel {
  readonly folderSlug: string;
  readonly mailboxId: string;
  readonly items: ThreadSummaryData[];
  readonly total: number;
  readonly page: number;
  readonly perPage: number;
  searchQuery: string;
  readonly routePath?: string;

  constructor(params: ThreadListParams) {
    this.folderSlug = params.folderSlug;
    this.mailboxId = params.mailboxId;
    this.items = params.items;
    this.total = params.total;
    this.page = params.page ?? 1;
    this.perPage = params.perPage ?? 25;
    this.searchQuery = params.searchQuery ?? "";
    this.routePath = params.routePath;
  }

  get folderTitle(): string {
    const map: Record<string, string> = {
      inbox: "Kotak Masuk",
      starred: "Berbintang",
      outbox: "Kotak Keluar",
      sent: "Terkirim",
      drafts: "Draf",
      spam: "Spam",
      trash: "Sampah",
    };
    return map[this.folderSlug] ?? this.folderSlug;
  }
}
