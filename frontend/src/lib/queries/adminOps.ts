import * as grpc from "@grpc/grpc-js";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

export interface ServerStatsData {
  totalDomains: number;
  totalMailboxes: number;
  totalMessages: number;
  pendingQueue: number;
  sentQueue: number;
  failedQueue: number;
}

export interface CertificateData {
  id: string;
  commonName: string;
  isActive: boolean;
  expiresAt: string;
}

export interface AuditLogData {
  id: string;
  action: string;
  resourceType: string;
  ipAddress: string;
  createdAt: string;
}

interface GrpcAdminOpsClient extends grpc.Client {
  GetServerStats(
    req: Record<string, never>,
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        total_domains: string;
        total_mailboxes: string;
        total_messages: string;
        pending_queue: string;
        sent_queue: string;
        failed_queue: string;
      },
    ) => void,
  ): void;
  ListCertificates(
    req: Record<string, never>,
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        items: Array<{ id: string; common_name: string; is_active: boolean; expires_at: string }>;
      },
    ) => void,
  ): void;
  ListAuditLogs(
    req: Record<string, never>,
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        items: Array<{
          id: string;
          action: string;
          resource_type: string;
          ip_address: string;
          created_at: string;
        }>;
      },
    ) => void,
  ): void;
}

export async function fetchServerStats(): Promise<ServerStatsData> {
  const empty: ServerStatsData = {
    totalDomains: 0,
    totalMailboxes: 0,
    totalMessages: 0,
    pendingQueue: 0,
    sentQueue: 0,
    failedQueue: 0,
  };
  const token = await getSessionToken();
  if (!token) return empty;
  try {
    const client = getDkamailServiceClient<GrpcAdminOpsClient>(
      "queue/queue.proto",
      "queue",
      "QueueService",
    );
    return await new Promise((resolve) => {
      client.GetServerStats({}, createAuthMetadata(token), (err, res) => {
        if (err || !res) {
          resolve(empty);
          return;
        }
        resolve({
          totalDomains: Number(res.total_domains ?? 0),
          totalMailboxes: Number(res.total_mailboxes ?? 0),
          totalMessages: Number(res.total_messages ?? 0),
          pendingQueue: Number(res.pending_queue ?? 0),
          sentQueue: Number(res.sent_queue ?? 0),
          failedQueue: Number(res.failed_queue ?? 0),
        });
      });
    });
  } catch {
    return empty;
  }
}

export async function fetchCertificates(): Promise<CertificateData[]> {
  const token = await getSessionToken();
  if (!token) return [];
  try {
    const client = getDkamailServiceClient<GrpcAdminOpsClient>(
      "queue/queue.proto",
      "queue",
      "QueueService",
    );
    return await new Promise((resolve) => {
      client.ListCertificates({}, createAuthMetadata(token), (err, res) => {
        if (err || !res?.items) {
          resolve([]);
          return;
        }
        resolve(
          res.items.map((c) => ({
            id: c.id,
            commonName: c.common_name,
            isActive: c.is_active,
            expiresAt: c.expires_at,
          })),
        );
      });
    });
  } catch {
    return [];
  }
}

export async function fetchAuditLogs(): Promise<AuditLogData[]> {
  const token = await getSessionToken();
  if (!token) return [];
  try {
    const client = getDkamailServiceClient<GrpcAdminOpsClient>(
      "queue/queue.proto",
      "queue",
      "QueueService",
    );
    return await new Promise((resolve) => {
      client.ListAuditLogs({}, createAuthMetadata(token), (err, res) => {
        if (err || !res?.items) {
          resolve([]);
          return;
        }
        resolve(
          res.items.map((a) => ({
            id: a.id,
            action: a.action,
            resourceType: a.resource_type,
            ipAddress: a.ip_address,
            createdAt: a.created_at,
          })),
        );
      });
    });
  } catch {
    return [];
  }
}
