import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function StarredPage() {
  const mailbox = await fetchActiveMailbox();
  const data = mailbox ? await fetchFolderThreads(mailbox.id, "inbox") : { items: [], total: 0 };
  const starred = data.items.filter((t) => t.isStarred);

  return (
    <MailShell activeFolder="starred">
      <ThreadList
        model={{
          folderSlug: "starred",
          mailboxId: mailbox?.id ?? "",
          items: starred,
          total: starred.length,
        }}
      />
    </MailShell>
  );
}
