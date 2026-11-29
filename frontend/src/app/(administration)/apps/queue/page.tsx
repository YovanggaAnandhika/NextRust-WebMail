import { AdminShell } from "@/components/layout/AdminShell";
import { fetchQueueJobs } from "@/lib/queries/admin";

export default async function QueueMonitorPage() {
  const data = await fetchQueueJobs();

  return (
    <AdminShell activeMenu="queue">
      <div className="w-full space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Antrean SMTP Outbound</h1>
          <p className="text-sm text-slate-500">
            Pantau status pengiriman email ke server MX tujuan ({data.total} job).
          </p>
        </div>

        <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
              <tr>
                <th className="px-4 py-3">Pengirim</th>
                <th className="px-4 py-3">Penerima</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Retry</th>
                <th className="px-4 py-3">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Antrean kosong.
                  </td>
                </tr>
              ) : (
                data.items.map((job) => (
                  <tr key={job.id}>
                    <td className="px-4 py-3 font-mono text-xs">{job.senderAddress}</td>
                    <td className="px-4 py-3 font-mono text-xs">{job.recipientAddress}</td>
                    <td className="px-4 py-3 text-xs font-semibold uppercase">{job.status}</td>
                    <td className="px-4 py-3 text-xs">{job.retryCount}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{job.lastError || "-"}</td>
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
