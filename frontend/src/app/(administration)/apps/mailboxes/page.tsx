import { AdminShell } from "@/components/layout/AdminShell";
import { Users } from "lucide-react";

export default function AdminMailboxesPage() {
  return (
    <AdminShell activeMenu="mailboxes">
      <div className="w-full space-y-5">
        <div className="rounded-xl border border-subtle bg-surface px-5 py-4 shadow-sm">
          <h1 className="text-xl font-bold text-primary">Mailbox & Kuota Pengguna</h1>
          <p className="text-xs text-secondary">
            Kelola alamat email (`user@domain`), batas penyimpanan, alias, dan forwarding.
          </p>
        </div>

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
