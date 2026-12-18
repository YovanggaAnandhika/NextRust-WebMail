"use server";

import * as grpc from "@grpc/grpc-js";
import { redirect } from "next/navigation";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

interface GrpcAdminMailboxClient extends grpc.Client {
  CreateMailbox(
    req: {
      user_id: string;
      domain_id: string;
      local_part: string;
      display_name: string;
      storage_limit_bytes: number;
    },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null) => void,
  ): void;
}

export async function createAdminMailboxAction(formData: FormData): Promise<{ error?: string }> {
  const token = await getSessionToken();
  if (!token) return { error: "Sesi berakhir" };

  const domainId = String(formData.get("domainId") ?? "");
  const localPart = String(formData.get("localPart") ?? "").trim();
  const displayName = String(formData.get("displayName") ?? "").trim();

  try {
    const client = getDkamailServiceClient<GrpcAdminMailboxClient>(
      "mailboxes/mailboxes.proto",
      "mailboxes",
      "MailboxService",
    );
    const md = createAuthMetadata(token);

    await new Promise<void>((resolve, reject) => {
      client.CreateMailbox(
        {
          user_id: "",
          domain_id: domainId,
          local_part: localPart,
          display_name: displayName,
          storage_limit_bytes: 5_368_709_120,
        },
        md,
        (err) => {
          if (err) reject(err);
          else resolve();
        },
      );
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gagal membuat mailbox" };
  }

  redirect("/admin/mail/mailboxes");
}
