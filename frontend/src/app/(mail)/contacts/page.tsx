import { MailShell } from "@/components/layout/MailShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Users, Plus, Search } from "lucide-react";

export default function ContactsPage() {
  return (
    <MailShell activeFolder="contacts">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Webmail", href: "/inbox" },
              { label: "Kontak" },
            ],
            title: "Kontak & Buku Alamat",
            description: "Simpan alamat penerima dan grup distribusi email.",
            backHref: "/inbox",
          }}
          actions={
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Tambah Kontak
            </button>
          }
        />

        <div className="flex w-full items-center rounded-xl border border-subtle bg-surface px-4 py-3 shadow-sm">
          <Search className="mr-2.5 h-4 w-4 text-secondary" />
          <input
            type="text"
            placeholder="Cari nama atau email kontak..."
            className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
          />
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
