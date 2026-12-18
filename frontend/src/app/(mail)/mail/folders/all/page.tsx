import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function AllMailPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; filter?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const perPage = 25;
  const searchQuery = sp.q ?? "";
  const filterMode = sp.filter ?? "all";

  const mailbox = await fetchActiveMailbox();
  const data = mailbox
    ? await fetchFolderThreads(mailbox.id, "all", page, perPage, searchQuery, filterMode)
    : { items: [], total: 0 };

  return (
    <MailShell activeFolder="all">
      <ThreadList
        model={{
          folderSlug: "all",
          mailboxId: mailbox?.id ?? "",
          items: data.items,
          total: data.total,
          page,
          perPage,
          searchQuery,
        }}
      />
    </MailShell>
  );
}
