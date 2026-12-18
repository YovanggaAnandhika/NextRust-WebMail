import { AdminShell } from "@/components/layout/AdminShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Users } from "lucide-react";

export default function AdminMailboxesPage() {
  return (
    <AdminShell activeMenu="mailboxes">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Admin Console", href: "/admin/mail/domains" },
              { label: "Mailbox & Kuota" },
            ],
            title: "Mailbox & Kuota Pengguna",
            description: "Kelola alamat email (user@domain), batas penyimpanan, alias, dan forwarding.",
            backHref: "/admin/mail/domains",
          }}
        />

        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-subtle bg-surface p-14 text-center shadow-sm">
          <Users className="h-10 w-10 text-secondary opacity-40" />
          <p className="text-sm font-medium text-primary">Belum ada mailbox aktif</p>
          <p className="text-xs text-secondary">
            Tambahkan domain terlebih dahulu di menu Domain & DNS untuk membuat mailbox.
          </p>
        </div>
      </div>
    </AdminShell>
  );
}
