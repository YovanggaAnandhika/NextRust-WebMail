import { AdminShell } from "@/components/layout/AdminShell";
import { fetchAuditLogs } from "@/lib/queries/adminOps";
import { FileClock } from "lucide-react";

export default async function AdminAuditLogsPage() {
  const logs = await fetchAuditLogs();

  return (
    <AdminShell activeMenu="audit-logs">
      <div className="glass-panel min-h-full w-full divide-y divide-subtle rounded-none border-x-0 border-t-0 shadow-none">
        <div className="px-6 py-5">
          <h1 className="text-base font-semibold text-primary">Audit Log Sistem</h1>
          <p className="mt-1 text-xs text-secondary">
            Catatan aktivitas administratif, perubahan konfigurasi, dan keamanan.
          </p>
        </div>

        <div className="divide-y divide-subtle">
          {logs.length === 0 ? (
            <p className="px-6 py-5 text-sm text-secondary">Belum ada catatan audit log.</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="flex items-center justify-between gap-4 px-6 py-4 text-sm">
                <div className="flex items-center gap-3">
                  <FileClock className="h-4 w-4 text-secondary" strokeWidth={1.75} />
                  <div>
                    <p className="font-medium text-primary">{log.action}</p>
                    <p className="text-xs text-secondary">
                      {log.resourceType} {log.ipAddress ? `• ${log.ipAddress}` : ""}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-secondary">
                  {new Date(log.createdAt).toLocaleString("id-ID")}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}
