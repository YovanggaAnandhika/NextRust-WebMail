import { MailShell } from "@/components/layout/MailShell";
import { Users, Plus } from "lucide-react";

export default function ContactsPage() {
  return (
    <MailShell activeFolder="contacts">
      <div className="w-full space-y-5">
        <div className="flex w-full items-center justify-between rounded-xl border border-subtle bg-surface px-5 py-4 shadow-sm">
          <div>
            <h1 className="text-xl font-bold text-primary">Kontak & Buku Alamat</h1>
            <p className="text-xs text-secondary">
              Simpan alamat penerima dan grup distribusi email.
            </p>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Tambah Kontak
          </button>
        </div>

        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-subtle bg-surface p-14 text-center shadow-sm">
          <Users className="h-10 w-10 text-secondary opacity-40" />
          <p className="text-sm font-medium text-primary">Belum ada kontak tersimpan</p>
          <p className="text-xs text-secondary">
            Kontak yang sering Anda hubungi akan muncul di sini.
          </p>
        </div>
      </div>
    </MailShell>
  );
}
