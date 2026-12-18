"use server";

import * as grpc from "@grpc/grpc-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

interface GrpcDomainMutClient extends grpc.Client {
  CreateDomain(
    req: {
      name: string;
      mail_host: string;
      mail_server_ip: string;
      cloudflare_zone_id: string;
    },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null, res?: { id: string }) => void,
  ): void;
  VerifyDomainDns(
    req: { domain_id: string },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null, res?: { id: string }) => void,
  ): void;
  UpdateDomain(
    req: {
      domain_id: string;
      mail_host: string;
      cloudflare_zone_id: string;
      is_active: boolean;
    },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null, res?: { id: string }) => void,
  ): void;
  DeleteDomain(
    req: { domain_id: string },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null, res?: { success: boolean }) => void,
  ): void;
}

export async function createDomainAction(formData: FormData): Promise<{ error?: string }> {
  const token = await getSessionToken();
  if (!token) return { error: "Sesi berakhir" };

  const name = String(formData.get("name") ?? "").trim();
  const mailHost = String(formData.get("mailHost") ?? "").trim();
  const mailServerIp = String(formData.get("mailServerIp") ?? "").trim();
  const cloudflareZoneId = String(formData.get("cloudflareZoneId") ?? "").trim();

  let createdId = "";
  try {
    const client = getDkamailServiceClient<GrpcDomainMutClient>(
      "domains/domains.proto",
      "domains",
      "DomainService",
    );
    const md = createAuthMetadata(token);

    createdId = await new Promise<string>((resolve, reject) => {
      client.CreateDomain(
        {
          name,
          mail_host: mailHost,
          mail_server_ip: mailServerIp,
          cloudflare_zone_id: cloudflareZoneId,
        },
        md,
        (err, res) => {
          if (err || !res) reject(err ?? new Error("Gagal menambah domain"));
          else resolve(res.id);
        },
      );
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gagal menambah domain" };
  }

  redirect(`/admin/mail/domains/${createdId}`);
}

export async function verifyDomainDnsAction(domainId: string): Promise<void> {
  const token = await getSessionToken();
  if (!token) return;

  const client = getDkamailServiceClient<GrpcDomainMutClient>(
    "domains/domains.proto",
    "domains",
    "DomainService",
  );
  const md = createAuthMetadata(token);

  await new Promise<void>((resolve) => {
    client.VerifyDomainDns({ domain_id: domainId }, md, () => resolve());
  });

  redirect(`/admin/mail/domains/${domainId}`);
}

export async function updateDomainAction(params: {
  domainId: string;
  mailHost: string;
  cloudflareZoneId: string;
  isActive: boolean;
}): Promise<{ error?: string }> {
  const token = await getSessionToken();
  if (!token) return { error: "Sesi berakhir" };

  const client = getDkamailServiceClient<GrpcDomainMutClient>(
    "domains/domains.proto",
    "domains",
    "DomainService",
  );
  const err = await new Promise<grpc.ServiceError | null>((resolve) => {
    client.UpdateDomain(
      {
        domain_id: params.domainId,
        mail_host: params.mailHost,
        cloudflare_zone_id: params.cloudflareZoneId,
        is_active: params.isActive,
      },
      createAuthMetadata(token),
      (e) => resolve(e),
    );
  });
  if (err) return { error: err.details || err.message };
  revalidatePath("/admin/mail/domains");
  revalidatePath(`/admin/mail/domains/${params.domainId}`);
  return {};
}

export async function deleteDomainAction(domainId: string): Promise<void> {
  const token = await getSessionToken();
  if (!token) return;

  const client = getDkamailServiceClient<GrpcDomainMutClient>(
    "domains/domains.proto",
    "domains",
    "DomainService",
  );
  await new Promise<void>((resolve) => {
    client.DeleteDomain({ domain_id: domainId }, createAuthMetadata(token), () => resolve());
  });
  revalidatePath("/admin/mail/domains");
}
