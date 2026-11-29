import * as grpc from "@grpc/grpc-js";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";
import { ThreadSummaryData } from "@/lib/models/ThreadModel";

interface GrpcMailboxClient extends grpc.Client {
  ListMailboxes(
    req: { page: number; per_page: number },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: { items: Array<{ id: string; email_address: string }> },
    ) => void,
  ): void;
}

interface GrpcMessageClient extends grpc.Client {
  ListThreads(
    req: {
      mailbox_id: string;
      folder_slug: string;
      search_query: string;
      page: number;
      per_page: number;
      filter_mode: string;
    },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        items: Array<{
          id: string;
          subject: string;
          snippet: string;
          message_count: number;
          unread_count: number;
          is_starred: boolean;
          last_message_at: string;
          sender_preview: string;
        }>;
        total: string;
      },
    ) => void,
  ): void;
}

export async function fetchActiveMailbox(): Promise<{ id: string; email: string } | null> {
  const token = await getSessionToken();
  if (!token) return null;

  try {
    const client = getDkamailServiceClient<GrpcMailboxClient>(
      "mailboxes/mailboxes.proto",
      "mailboxes",
      "MailboxService",
    );
    const md = createAuthMetadata(token);

    return await new Promise((resolve) => {
      client.ListMailboxes({ page: 1, per_page: 1 }, md, (err, res) => {
        if (err || !res?.items?.length) {
          resolve(null);
          return;
        }
        resolve({ id: res.items[0].id, email: res.items[0].email_address });
      });
    });
  } catch {
    return null;
  }
}

export async function fetchFolderThreads(
  mailboxId: string,
  folderSlug: string,
  page = 1,
  perPage = 25,
  searchQuery = "",
  filterMode = "all",
): Promise<{ items: ThreadSummaryData[]; total: number }> {
  const token = await getSessionToken();
  if (!token || !mailboxId) return { items: [], total: 0 };

  try {
    const client = getDkamailServiceClient<GrpcMessageClient>(
      "messages/messages.proto",
      "messages",
      "MessageService",
    );
    const md = createAuthMetadata(token);

    return await new Promise((resolve) => {
      client.ListThreads(
        {
          mailbox_id: mailboxId,
          folder_slug: folderSlug,
          search_query: searchQuery,
          page,
          per_page: perPage,
          filter_mode: filterMode === "all" ? "" : filterMode,
        },
        md,
        (err, res) => {
          if (err || !res) {
            resolve({ items: [], total: 0 });
            return;
          }
          resolve({
            items: (res.items ?? []).map((t) => ({
              id: t.id,
              subject: t.subject,
              snippet: t.snippet,
              messageCount: t.message_count,
              unreadCount: t.unread_count,
              isStarred: t.is_starred,
              lastMessageAt: t.last_message_at,
              senderPreview: t.sender_preview,
            })),
            total: Number(res.total ?? 0),
          });
        },
      );
    });
  } catch {
    return { items: [], total: 0 };
  }
}
