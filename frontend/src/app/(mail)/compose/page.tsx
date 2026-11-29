import { MailShell } from "@/components/layout/MailShell";
import { ComposeEditor } from "@/components/mail/ComposeEditor";
import { ComposeModel } from "@/lib/models/ComposeModel";
import { fetchActiveMailbox } from "@/lib/queries/mail";

export default async function ComposePage() {
  const mailbox = await fetchActiveMailbox();
  const model = new ComposeModel({
    mailboxId: mailbox?.id ?? "",
    fromAddress: mailbox?.email ?? "user@dkamail.local",
  });

  return (
    <MailShell activeFolder="compose">
      <ComposeEditor model={model} />
    </MailShell>
  );
}
