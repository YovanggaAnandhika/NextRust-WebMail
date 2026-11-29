import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function SpamPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const perPage = 25;

  const mailbox = await fetchActiveMailbox();
  const data = mailbox
    ? await fetchFolderThreads(mailbox.id, "spam", page, perPage)
    : { items: [], total: 0 };

  return (
    <MailShell activeFolder="spam">
      <ThreadList
        model={{
          folderSlug: "spam",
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
