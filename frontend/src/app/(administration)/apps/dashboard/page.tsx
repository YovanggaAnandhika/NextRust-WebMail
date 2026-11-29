import { AdminShell } from "@/components/layout/AdminShell";
import { fetchServerStats } from "@/lib/queries/adminOps";
import { CheckCircle2, Globe, Mail, Server, Users, Activity } from "lucide-react";

const PROTOCOL_PORTS = [
  { port: "25", label: "SMTP Inbound MTA", security: "STARTTLS + SPF" },
  { port: "587", label: "SMTP Submission", security: "STARTTLS + AUTH PLAIN" },
  { port: "465", label: "SMTPS", security: "Implicit TLS" },
  { port: "143", label: "IMAP4rev1", security: "STARTTLS" },
  { port: "993", label: "IMAPS", security: "Implicit TLS" },
];

export default async function AdminDashboardPage() {
  const stats = await fetchServerStats();

  const metrics = [
    { label: "Total Domain", value: stats.totalDomains, icon: Globe },
    { label: "Mailbox Aktif", value: stats.totalMailboxes, icon: Users },
    { label: "Total Pesan", value: stats.totalMessages, icon: Mail },
    { label: "Antrean Pending", value: stats.pendingQueue, icon: Activity },
    { label: "Terkirim (Queue)", value: stats.sentQueue, icon: Server },
    { label: "Gagal / Bounce", value: stats.failedQueue, icon: Activity },
  ];

  return (
    <AdminShell activeMenu="dashboard">
      <div className="glass-panel min-h-full w-full divide-y divide-subtle rounded-none border-x-0 border-t-0 shadow-none">
        <div className="px-6 py-5">
          <h1 className="text-base font-semibold text-primary">Dashboard Core Mail Server</h1>
          <p className="mt-1 text-xs text-secondary">
            Ringkasan kapasitas, antrean relay, dan status listener SMTP/IMAP aktif.
          </p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-subtle sm:grid-cols-3 lg:grid-cols-6">
          {metrics.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="px-5 py-4">
                <div className="flex items-center gap-2 text-xs text-secondary">
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{m.label}</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-primary">{m.value}</p>
              </div>
            );
          })}
        </div>

        <div className="divide-y divide-subtle">
          <div className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-secondary">
            Status Listener Protokol
          </div>
          {PROTOCOL_PORTS.map((p) => (
            <div key={p.port} className="flex items-center justify-between px-6 py-3.5 text-sm">
              <div className="flex items-center gap-3">
                <span className="w-12 font-mono font-semibold text-primary">:{p.port}</span>
                <span className="font-medium text-primary">{p.label}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-secondary">{p.security}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-[11px] font-medium text-success">
                  <CheckCircle2 className="h-3 w-3" /> Aktif
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
