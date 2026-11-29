import { AdminShell } from "@/components/layout/AdminShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { fetchQueueJobs } from "@/lib/queries/admin";

export default async function QueueMonitorPage() {
  const data = await fetchQueueJobs();

  return (
    <AdminShell activeMenu="queue">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Admin Console", href: "/apps/domains" },
              { label: "Antrean SMTP Outbound" },
            ],
            title: "Antrean SMTP Outbound",
            description: `Pantau status pengiriman email ke server MX tujuan (${data.total} job).`,
            backHref: "/apps/domains",
          }}
        />

        <div className="w-full overflow-x-auto rounded-xl border border-subtle bg-surface shadow-sm">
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
        </div>
      </div>
    </AdminShell>
  );
}
