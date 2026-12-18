import { MailShell } from "@/components/layout/MailShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { CreateContactForm } from "@/components/contacts/CreateContactForm";

export default function CreateContactPage() {
  return (
    <MailShell activeFolder="contacts">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Webmail", href: "/mail/folders/inbox" },
              { label: "Kontak", href: "/mail/contacts" },
              { label: "Tambah Kontak" },
            ],
            title: "Tambah Kontak Baru",
            description: "Simpan alamat email ke buku alamat pribadi Anda.",
            backHref: "/mail/contacts",
          }}
        />
        <CreateContactForm />
      </div>
    </MailShell>
  );
}
