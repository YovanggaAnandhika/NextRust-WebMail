import { MailShell } from "@/components/layout/MailShell";
import { ComposeEditor } from "@/components/mail/ComposeEditor";
import { PageHeader } from "@/components/ui/PageHeader";
import { fetchActiveMailbox } from "@/lib/queries/mail";

export default async function ComposePage({
  searchParams,
}: {
  searchParams: Promise<{ to?: string; subject?: string }>;
}) {
  const sp = await searchParams;
  const mailbox = await fetchActiveMailbox();

  return (
    <MailShell activeFolder="compose">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Webmail", href: "/mail/folders/inbox" },
              { label: "Tulis Email" },
            ],
            title: "Tulis Email Baru",
            description: "Kirim pesan terenkripsi dengan tanda tangan DKIM otomatis.",
            backHref: "/mail/folders/inbox",
          }}
        />
        <div className="p-6">
          <ComposeEditor
            model={{
              mailboxId: mailbox?.id ?? "",
              fromAddress: mailbox?.email ?? "user@dkamail.local",
              defaultTo: sp.to ? [sp.to] : [],
              defaultSubject: sp.subject ?? "",
            }}
          />
        </div>
      </div>
    </MailShell>
  );
}
