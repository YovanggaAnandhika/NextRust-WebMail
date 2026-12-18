import { MailShell } from "@/components/layout/MailShell";
import { ThreadList } from "@/components/mail/ThreadList";
import { fetchActiveMailbox, fetchFolderThreads } from "@/lib/queries/mail";

export default async function LabelFolderPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; q?: string; filter?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const perPage = 25;
  const searchQuery = sp.q ?? "";
  const filterMode = sp.filter ?? "all";

  const mailbox = await fetchActiveMailbox();
  const data = mailbox
    ? await fetchFolderThreads(mailbox.id, slug, page, perPage, searchQuery, filterMode)
    : { items: [], total: 0 };

  return (
    <MailShell activeFolder={`label:${slug}`}>
      <ThreadList
        model={{
          folderSlug: slug,
          routePath: `/mail/labels/${slug}`,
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
