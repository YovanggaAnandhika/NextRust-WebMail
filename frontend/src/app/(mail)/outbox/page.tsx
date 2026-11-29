import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function OutboxPage() {
  const mailbox = await fetchActiveMailbox();
  const data = mailbox ? await fetchFolderThreads(mailbox.id, "outbox") : { items: [], total: 0 };

  return (
    <MailShell activeFolder="outbox">
      <ThreadList
        model={{
          folderSlug: "outbox",
          mailboxId: mailbox?.id ?? "",
          items: data.items,
          total: data.total,
        }}
      />
    </MailShell>
  );
}
