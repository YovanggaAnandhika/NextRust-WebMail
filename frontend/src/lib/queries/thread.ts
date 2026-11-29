import * as grpc from "@grpc/grpc-js";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

export interface ThreadMessageItem {
  id: string;
  threadId: string;
  rfcMessageId: string;
  subject: string;
  bodyText: string;
  bodyHtml: string;
  receivedAt: string;
  recipients: Array<{
    recipientType: string;
    displayName: string;
    emailAddress: string;
  }>;
  flags: string[];
}

export interface ThreadDetailData {
  id: string;
  subject: string;
  isStarred: boolean;
  messageCount: number;
  messages: ThreadMessageItem[];
}

interface GrpcGetThreadClient extends grpc.Client {
  GetThread(
    req: { thread_id: string },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        thread?: {
          id: string;
          subject: string;
          is_starred: boolean;
          message_count: number;
        };
        messages?: Array<{
          id: string;
          thread_id: string;
          rfc_message_id: string;
          subject: string;
          body_text: string;
          body_html: string;
          received_at: string;
          recipients?: Array<{
            recipient_type: string;
            display_name: string;
            email_address: string;
          }>;
          flags?: string[];
        }>;
      },
    ) => void,
  ): void;
}

export async function fetchThreadDetail(threadId: string): Promise<ThreadDetailData | null> {
  const token = await getSessionToken();
  if (!token || !threadId) return null;

  try {
    const client = getDkamailServiceClient<GrpcGetThreadClient>(
      "messages/messages.proto",
      "messages",
      "MessageService",
    );
    const md = createAuthMetadata(token);

    return await new Promise((resolve) => {
      client.GetThread({ thread_id: threadId }, md, (err, res) => {
        if (err || !res?.thread) {
          resolve(null);
          return;
        }
        resolve({
          id: res.thread.id,
          subject: res.thread.subject,
          isStarred: res.thread.is_starred,
          messageCount: res.thread.message_count,
          messages: (res.messages ?? []).map((m) => ({
            id: m.id,
            threadId: m.thread_id,
            rfcMessageId: m.rfc_message_id,
            subject: m.subject,
            bodyText: m.body_text,
            bodyHtml: m.body_html,
            receivedAt: m.received_at,
            recipients: (m.recipients ?? []).map((r) => ({
              recipientType: r.recipient_type,
              displayName: r.display_name,
              emailAddress: r.email_address,
            })),
            flags: m.flags ?? [],
          })),
        });
      });
    });
  } catch {
    return null;
  }
}
