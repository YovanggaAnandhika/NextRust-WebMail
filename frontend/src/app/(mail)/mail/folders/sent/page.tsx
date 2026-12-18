import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function SentPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const perPage = 25;

  const mailbox = await fetchActiveMailbox();
  const data = mailbox
    ? await fetchFolderThreads(mailbox.id, "sent", page, perPage)
    : { items: [], total: 0 };

  return (
    <MailShell activeFolder="sent">
      <ThreadList
        model={{
          folderSlug: "sent",
          mailboxId: mailbox?.id ?? "",
          items: data.items,
          total: data.total,
          page,
          perPage,
        }}
      />
    </MailShell>
  );
}
