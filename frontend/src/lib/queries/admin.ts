import * as grpc from "@grpc/grpc-js";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";
import { DomainItemData } from "@/lib/models/DomainModel";

interface GrpcDomainClient extends grpc.Client {
  ListDomains(
    req: { page: number; per_page: number },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        items: Array<{
          id: string;
          name: string;
          mail_host: string;
          cloudflare_zone_id: string;
          is_verified: boolean;
          is_active: boolean;
          dns_records: Array<{
            id: string;
            record_type: string;
            host_name: string;
            record_value: string;
            priority: number;
            proxied: boolean;
            is_verified: boolean;
          }>;
        }>;
        total: string;
      },
    ) => void,
  ): void;
}

interface GrpcQueueClient extends grpc.Client {
  ListQueueJobs(
    req: { status: string; page: number; per_page: number },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        items: Array<{
          id: string;
          message_id: string;
          sender_address: string;
          recipient_address: string;
          status: string;
          retry_count: number;
          last_error: string;
          next_attempt_at: string;
        }>;
        total: string;
      },
    ) => void,
  ): void;
}

export async function fetchDomains(
  page = 1,
  perPage = 25,
): Promise<{ items: DomainItemData[]; total: number }> {
  const token = await getSessionToken();
  if (!token) return { items: [], total: 0 };

  try {
    const client = getDkamailServiceClient<GrpcDomainClient>(
      "domains/domains.proto",
      "domains",
      "DomainService",
    );
    const md = createAuthMetadata(token);

    return await new Promise((resolve) => {
      client.ListDomains({ page, per_page: perPage }, md, (err, res) => {
        if (err || !res) {
          resolve({ items: [], total: 0 });
          return;
        }
        resolve({
          items: (res.items ?? []).map((d) => ({
            id: d.id,
            name: d.name,
            mailHost: d.mail_host,
            cloudflareZoneId: d.cloudflare_zone_id,
            isVerified: d.is_verified,
            isActive: d.is_active,
            dnsRecords: (d.dns_records ?? []).map((r) => ({
              id: r.id,
              recordType: r.record_type,
              hostName: r.host_name,
              recordValue: r.record_value,
              priority: r.priority,
              proxied: r.proxied,
              isVerified: r.is_verified,
            })),
          })),
          total: Number(res.total ?? 0),
        });
      });
    });
  } catch {
    return { items: [], total: 0 };
  }
}

export async function fetchQueueJobs(page = 1, perPage = 25) {
  const token = await getSessionToken();
  if (!token) return { items: [], total: 0 };

  try {
    const client = getDkamailServiceClient<GrpcQueueClient>(
      "queue/queue.proto",
      "queue",
      "QueueService",
    );
    const md = createAuthMetadata(token);

    return await new Promise<{
      items: Array<{
        id: string;
        senderAddress: string;
        recipientAddress: string;
        status: string;
        retryCount: number;
        lastError: string;
      }>;
      total: number;
    }>((resolve) => {
      client.ListQueueJobs({ status: "", page, per_page: perPage }, md, (err, res) => {
        if (err || !res) {
          resolve({ items: [], total: 0 });
          return;
        }
        resolve({
          items: (res.items ?? []).map((q) => ({
            id: q.id,
            senderAddress: q.sender_address,
            recipientAddress: q.recipient_address,
            status: q.status,
            retryCount: q.retry_count,
            lastError: q.last_error,
          })),
          total: Number(res.total ?? 0),
        });
      });
    });
  } catch {
    return { items: [], total: 0 };
  }
}
