import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function SentPage() {
  const mailbox = await fetchActiveMailbox();
  const data = mailbox ? await fetchFolderThreads(mailbox.id, "sent") : { items: [], total: 0 };

  return (
    <MailShell activeFolder="sent">
      <ThreadList
        model={{
          folderSlug: "sent",
          mailboxId: mailbox?.id ?? "",
          items: data.items,
          total: data.total,
        }}
      />
    </MailShell>
  );
}
