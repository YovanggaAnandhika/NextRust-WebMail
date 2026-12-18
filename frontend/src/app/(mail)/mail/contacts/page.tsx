import Link from "next/link";
import { MailShell } from "@/components/layout/MailShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { fetchContacts } from "@/lib/queries/contacts";
import { Users, Plus } from "lucide-react";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const perPage = 25;
  const data = await fetchContacts(page, perPage);

  return (
    <MailShell activeFolder="contacts">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Webmail", href: "/mail/folders/inbox" },
              { label: "Kontak" },
            ],
            title: "Kontak & Buku Alamat",
            description: `${data.total} kontak tersimpan`,
            backHref: "/mail/folders/inbox",
          }}
          actions={
            <Link
              href="/mail/contacts/create"
              className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground shadow-sm transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Tambah Kontak
            </Link>
          }
        />

        <div className="glass-panel w-full overflow-hidden rounded-2xl">
          {data.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 p-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Users className="h-6 w-6" strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-sm font-semibold text-primary">Belum ada kontak tersimpan</p>
                <p className="mt-1 text-xs text-secondary">
                  Tambahkan kontak atau jalankan --seed:demo untuk mengisi kontak contoh.
                </p>
              </div>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-subtle bg-elevated text-xs uppercase text-secondary">
                <tr>
                  <th className="px-5 py-3">Nama</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Telepon</th>
                  <th className="px-5 py-3">Perusahaan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {data.items.map((c) => (
                  <tr key={c.id} className="hover:bg-elevated/70">
                    <td className="px-5 py-3.5 font-medium text-primary">{c.fullName}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-accent">
                      {c.emailAddress}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-secondary">{c.phone || "-"}</td>
                    <td className="px-5 py-3.5 text-xs text-secondary">{c.company || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <PaginationBar
            model={{
              page,
              perPage,
              total: data.total,
              basePath: "/mail/contacts",
            }}
          />
        </div>
      </div>
    </MailShell>
  );
}
