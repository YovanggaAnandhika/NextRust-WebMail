"use server";

import * as grpc from "@grpc/grpc-js";
import { revalidatePath } from "next/cache";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

interface GrpcCertClient extends grpc.Client {
  SaveCertificate(
    req: { common_name: string; cert_pem: string; key_pem: string },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null) => void,
  ): void;
}

export async function saveCertificateAction(params: {
  commonName: string;
  certPem: string;
  keyPem: string;
}): Promise<{ error?: string }> {
  const token = await getSessionToken();
  if (!token) return { error: "Sesi tidak valid" };
  const client = getDkamailServiceClient<GrpcCertClient>(
    "queue/queue.proto",
    "queue",
    "QueueService",
  );
  const err = await new Promise<grpc.ServiceError | null>((resolve) => {
    client.SaveCertificate(
      {
        common_name: params.commonName,
        cert_pem: params.certPem,
        key_pem: params.keyPem,
      },
      createAuthMetadata(token),
      (e) => resolve(e),
    );
  });
  if (err) return { error: err.details || err.message };
  revalidatePath("/admin/mail/certificates");
  return {};
}
