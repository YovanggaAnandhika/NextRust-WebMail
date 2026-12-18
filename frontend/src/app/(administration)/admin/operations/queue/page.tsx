import { AdminShell } from "@/components/layout/AdminShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { fetchQueueJobs } from "@/lib/queries/admin";

export default async function QueueMonitorPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const perPage = 25;
  const data = await fetchQueueJobs(page, perPage);

  return (
    <AdminShell activeMenu="queue">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Admin Console", href: "/admin/mail/domains" },
              { label: "Antrean SMTP Outbound" },
            ],
            title: "Antrean SMTP Outbound",
            description: `Pantau status pengiriman email ke server MX tujuan (${data.total} job).`,
            backHref: "/admin/mail/domains",
          }}
        />

        <div className="glass-panel w-full overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-subtle bg-elevated text-xs uppercase text-secondary">
              <tr>
                <th className="px-5 py-3">Pengirim</th>
                <th className="px-5 py-3">Penerima</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Retry</th>
                <th className="px-5 py-3">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-secondary">
                    Antrean kosong.
                  </td>
                </tr>
              ) : (
                data.items.map((job) => (
                  <tr key={job.id} className="hover:bg-elevated">
                    <td className="px-5 py-3.5 font-mono text-xs text-primary">
                      {job.senderAddress}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-primary">
                      {job.recipientAddress}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold uppercase text-primary">
                      {job.status}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-secondary">{job.retryCount}</td>
                    <td className="px-5 py-3.5 text-xs text-secondary">
                      {job.lastError || "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <PaginationBar
            model={{
              page,
              perPage,
              total: data.total,
              basePath: "/admin/operations/queue",
            }}
          />
        </div>
      </div>
    </AdminShell>
  );
}
