import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function SpamPage() {
  const mailbox = await fetchActiveMailbox();
  const data = mailbox ? await fetchFolderThreads(mailbox.id, "spam") : { items: [], total: 0 };

  return (
    <MailShell activeFolder="spam">
      <ThreadList
        model={{
          folderSlug: "spam",
          mailboxId: mailbox?.id ?? "",
          items: data.items,
          total: data.total,
        }}
      />
    </MailShell>
  );
}
