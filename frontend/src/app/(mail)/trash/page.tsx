import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { ThreadListModel } from "@/lib/models/ThreadModel";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function TrashPage() {
  const mailbox = await fetchActiveMailbox();
  const data = mailbox ? await fetchFolderThreads(mailbox.id, "trash") : { items: [], total: 0 };
  const model = new ThreadListModel({
    folderSlug: "trash",
    mailboxId: mailbox?.id ?? "",
    items: data.items,
    total: data.total,
  });

  return (
    <MailShell activeFolder="trash">
      <ThreadList model={model} />
    </MailShell>
  );
}
