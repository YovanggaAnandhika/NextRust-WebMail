"use server";

import * as grpc from "@grpc/grpc-js";
import { createAuthMetadata } from "@/lib/grpc/client";
import { createGrpcClient, loadProtoPackage } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

interface GrpcMessageClient extends grpc.Client {
  SendMail(
    req: {
      mailbox_id: string;
      to_addresses: string[];
      cc_addresses: string[];
      bcc_addresses: string[];
      subject: string;
      body_text: string;
      body_html: string;
      in_reply_to: string;
    },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null, res?: { message_id: string; status: string }) => void,
  ): void;
}

export async function sendMailAction(payload: {
  mailboxId: string;
  toAddresses: string[];
  ccAddresses: string[];
  subject: string;
  bodyText: string;
  bodyHtml: string;
  inReplyTo?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, error: "Sesi berakhir, silakan login ulang" };
  }

  try {
    const pkg = loadProtoPackage("messages/messages.proto");
    const dkamail = pkg.dkamail as {
      messages: {
        MessageService: new (addr: string, creds: grpc.ChannelCredentials) => GrpcMessageClient;
      };
    };
    const client = createGrpcClient(dkamail.messages.MessageService);
    const md = createAuthMetadata(token);

    await new Promise<void>((resolve, reject) => {
      client.SendMail(
        {
          mailbox_id: payload.mailboxId,
          to_addresses: payload.toAddresses,
          cc_addresses: payload.ccAddresses,
          bcc_addresses: [],
          subject: payload.subject,
          body_text: payload.bodyText,
          body_html: payload.bodyHtml,
          in_reply_to: payload.inReplyTo ?? "",
        },
        md,
        (err) => {
          if (err) reject(err);
          else resolve();
        },
      );
    });

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal mengirim email" };
  }
}
