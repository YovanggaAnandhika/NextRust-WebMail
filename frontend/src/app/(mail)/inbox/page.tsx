import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { ThreadListModel } from "@/lib/models/ThreadModel";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function InboxPage() {
  const mailbox = await fetchActiveMailbox();
  const data = mailbox ? await fetchFolderThreads(mailbox.id, "inbox") : { items: [], total: 0 };
  const model = new ThreadListModel({
    folderSlug: "inbox",
    mailboxId: mailbox?.id ?? "",
    items: data.items,
    total: data.total,
  });

  return (
    <MailShell activeFolder="inbox">
      <ThreadList model={model} />
    </MailShell>
  );
}
