import { notFound } from "next/navigation";
import { MailShell } from "@/components/layout/MailShell";
import { ThreadView } from "@/components/mail/ThreadView";
import { fetchActiveMailbox } from "@/lib/queries/mail";
import { fetchThreadDetail } from "@/lib/queries/thread";

export default async function ThreadDetailPage({
  params,
}: {
  params: Promise<{ threadId: string }>;
}) {
  const { threadId } = await params;
  const [thread, mailbox] = await Promise.all([
    fetchThreadDetail(threadId),
    fetchActiveMailbox(),
  ]);

  if (!thread) {
    notFound();
  }

  return (
    <MailShell activeFolder="inbox">
      <ThreadView model={thread} mailboxId={mailbox?.id ?? ""} />
    </MailShell>
  );
}
