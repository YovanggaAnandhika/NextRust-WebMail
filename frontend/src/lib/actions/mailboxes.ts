"use server";

import * as grpc from "@grpc/grpc-js";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

interface GrpcMailboxMutClient extends grpc.Client {
  CreateAppPassword(
    req: { mailbox_id: string; label: string },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: { id: string; label: string; plain_password: string },
    ) => void,
  ): void;
}

export async function createAppPasswordAction(
  mailboxId: string,
  label: string,
): Promise<{ plainPassword?: string; error?: string }> {
  const token = await getSessionToken();
  if (!token || !mailboxId) return { error: "Mailbox tidak ditemukan" };

  try {
    const client = getDkamailServiceClient<GrpcMailboxMutClient>(
      "mailboxes/mailboxes.proto",
      "mailboxes",
      "MailboxService",
    );
    const md = createAuthMetadata(token);

    const plainPassword = await new Promise<string>((resolve, reject) => {
      client.CreateAppPassword({ mailbox_id: mailboxId, label }, md, (err, res) => {
        if (err || !res) reject(err ?? new Error("Gagal membuat App Password"));
        else resolve(res.plain_password);
      });
    });

    return { plainPassword };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gagal membuat App Password" };
  }
}
