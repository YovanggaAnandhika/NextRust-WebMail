import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { ThreadListModel } from "@/lib/models/ThreadModel";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function DraftsPage() {
  const mailbox = await fetchActiveMailbox();
  const data = mailbox ? await fetchFolderThreads(mailbox.id, "drafts") : { items: [], total: 0 };
  const model = new ThreadListModel({
    folderSlug: "drafts",
    mailboxId: mailbox?.id ?? "",
    items: data.items,
    total: data.total,
  });

  return (
    <MailShell activeFolder="drafts">
      <ThreadList model={model} />
    </MailShell>
  );
}
