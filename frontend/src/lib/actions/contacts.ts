"use server";

import * as grpc from "@grpc/grpc-js";
import { redirect } from "next/navigation";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

interface GrpcContactMutClient extends grpc.Client {
  CreateContact(
    req: { full_name: string; email_address: string; phone: string; company: string },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null) => void,
  ): void;
}

export async function createContactAction(formData: FormData): Promise<{ error?: string }> {
  const token = await getSessionToken();
  if (!token) return { error: "Sesi berakhir" };

  const fullName = String(formData.get("fullName") ?? "").trim();
  const emailAddress = String(formData.get("emailAddress") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const company = String(formData.get("company") ?? "").trim();

  try {
    const client = getDkamailServiceClient<GrpcContactMutClient>(
      "contacts/contacts.proto",
      "contacts",
      "ContactService",
    );
    const md = createAuthMetadata(token);

    await new Promise<void>((resolve, reject) => {
      client.CreateContact(
        { full_name: fullName, email_address: emailAddress, phone, company },
        md,
        (err) => {
          if (err) reject(err);
          else resolve();
        },
      );
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gagal menyimpan kontak" };
  }

  redirect("/mail/contacts");
}
