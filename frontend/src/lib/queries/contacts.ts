import * as grpc from "@grpc/grpc-js";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

export interface ContactItemData {
  id: string;
  fullName: string;
  emailAddress: string;
  phone: string;
  company: string;
}

interface GrpcContactClient extends grpc.Client {
  ListContacts(
    req: { search_query: string; page: number; per_page: number },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        items: Array<{
          id: string;
          full_name: string;
          email_address: string;
          phone: string;
          company: string;
        }>;
        total: string;
      },
    ) => void,
  ): void;
}

export async function fetchContacts(
  page = 1,
  perPage = 25,
  searchQuery = "",
): Promise<{ items: ContactItemData[]; total: number }> {
  const token = await getSessionToken();
  if (!token) return { items: [], total: 0 };

  try {
    const client = getDkamailServiceClient<GrpcContactClient>(
      "contacts/contacts.proto",
      "contacts",
      "ContactService",
    );
    const md = createAuthMetadata(token);

    return await new Promise((resolve) => {
      client.ListContacts({ search_query: searchQuery, page, per_page: perPage }, md, (err, res) => {
        if (err || !res) {
          resolve({ items: [], total: 0 });
          return;
        }
        resolve({
          items: (res.items ?? []).map((c) => ({
            id: c.id,
            fullName: c.full_name,
            emailAddress: c.email_address,
            phone: c.phone,
            company: c.company,
          })),
          total: Number(res.total ?? 0),
        });
      });
    });
  } catch {
    return { items: [], total: 0 };
  }
}
