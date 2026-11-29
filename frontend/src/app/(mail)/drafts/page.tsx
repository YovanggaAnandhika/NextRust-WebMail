import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function DraftsPage() {
  const mailbox = await fetchActiveMailbox();
  const data = mailbox ? await fetchFolderThreads(mailbox.id, "drafts") : { items: [], total: 0 };

  return (
    <MailShell activeFolder="drafts">
      <ThreadList
        model={{
          folderSlug: "drafts",
          mailboxId: mailbox?.id ?? "",
          items: data.items,
          total: data.total,
        }}
      />
    </MailShell>
  );
}
