import { MailShell } from "@/components/layout/MailShell";
import { ComposeEditor } from "@/components/mail/ComposeEditor";
import { PageHeader } from "@/components/ui/PageHeader";
import { fetchActiveMailbox } from "@/lib/queries/mail";

export default async function ComposePage() {
  const mailbox = await fetchActiveMailbox();

  return (
    <MailShell activeFolder="compose">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Webmail", href: "/inbox" },
              { label: "Tulis Email" },
            ],
            title: "Tulis Email Baru",
            description: "Kirim pesan terenkripsi dengan tanda tangan DKIM otomatis.",
            backHref: "/inbox",
          }}
        />
        <ComposeEditor
          model={{
            mailboxId: mailbox?.id ?? "",
            fromAddress: mailbox?.email ?? "user@dkamail.local",
          }}
        />
      </div>
    </MailShell>
  );
}
