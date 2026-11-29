import { MailShell } from "@/components/layout/MailShell";
import { ComposeEditor } from "@/components/mail/ComposeEditor";
import { fetchActiveMailbox } from "@/lib/queries/mail";

export default async function ComposePage() {
  const mailbox = await fetchActiveMailbox();

  return (
    <MailShell activeFolder="compose">
      <ComposeEditor
        model={{
          mailboxId: mailbox?.id ?? "",
          fromAddress: mailbox?.email ?? "user@dkamail.local",
        }}
      />
    </MailShell>
  );
}
