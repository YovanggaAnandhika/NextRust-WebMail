"use server";

import * as grpc from "@grpc/grpc-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

interface GrpcFlagsClient extends grpc.Client {
  UpdateThreadFlags(
    req: {
      thread_id: string;
      mark_read: boolean;
      mark_unread: boolean;
      toggle_star: boolean;
      move_to_folder_slug: string;
    },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null, res?: { success: boolean }) => void,
  ): void;
  BulkUpdateThreadFlags(
    req: {
      thread_ids: string[];
      mark_read: boolean;
      mark_unread: boolean;
      toggle_star: boolean;
      move_to_folder_slug: string;
    },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null, res?: { success: boolean }) => void,
  ): void;
}

export async function updateThreadFlagsAction(params: {
  threadId: string;
  markRead?: boolean;
  markUnread?: boolean;
  toggleStar?: boolean;
  moveToFolderSlug?: string;
}): Promise<void> {
  const token = await getSessionToken();
  if (!token) return;

  const client = getDkamailServiceClient<GrpcFlagsClient>(
    "messages/messages.proto",
    "messages",
    "MessageService",
  );
  const md = createAuthMetadata(token);

  await new Promise<void>((resolve) => {
    client.UpdateThreadFlags(
      {
        thread_id: params.threadId,
        mark_read: params.markRead ?? false,
        mark_unread: params.markUnread ?? false,
        toggle_star: params.toggleStar ?? false,
        move_to_folder_slug: params.moveToFolderSlug ?? "",
      },
      md,
      () => resolve(),
    );
  });

  if (params.moveToFolderSlug) {
    redirect("/inbox");
  }
  revalidatePath(`/thread/${params.threadId}`);
}

export async function bulkUpdateThreadFlagsAction(params: {
  threadIds: string[];
  markRead?: boolean;
  markUnread?: boolean;
  toggleStar?: boolean;
  moveToFolderSlug?: string;
}): Promise<void> {
  const token = await getSessionToken();
  if (!token || params.threadIds.length === 0) return;

  const client = getDkamailServiceClient<GrpcFlagsClient>(
    "messages/messages.proto",
    "messages",
    "MessageService",
  );
  const md = createAuthMetadata(token);

  await new Promise<void>((resolve) => {
    client.BulkUpdateThreadFlags(
      {
        thread_ids: params.threadIds,
        mark_read: params.markRead ?? false,
        mark_unread: params.markUnread ?? false,
        toggle_star: params.toggleStar ?? false,
        move_to_folder_slug: params.moveToFolderSlug ?? "",
      },
      md,
      () => resolve(),
    );
  });

  revalidatePath("/inbox");
  revalidatePath("/all");
  revalidatePath("/starred");
  revalidatePath("/sent");
  revalidatePath("/spam");
  revalidatePath("/trash");
}
