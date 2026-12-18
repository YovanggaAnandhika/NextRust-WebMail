import { AdminShell } from "@/components/layout/AdminShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Key } from "lucide-react";

const BUILTIN_ROLES = [
  { code: "super_admin", scope: "application", pattern: "*", desc: "Akses penuh seluruh sistem" },
  { code: "domain_admin", scope: "domain", pattern: "domain.*", desc: "Manajemen domain, DNS & mailbox" },
  { code: "mailbox_user", scope: "mailbox", pattern: "mailbox.*", desc: "Akses webmail, kirim & baca pesan" },
];

export default function AdminAccessPage() {
  return (
    <AdminShell activeMenu="access">
      <div className="w-full space-y-4">
        <PageHeader
          model={{
            breadcrumbs: [
              { label: "Admin Console", href: "/admin/mail/domains" },
              { label: "Peran & Izin" },
            ],
            title: "Peran & Izin (RBAC Wildcard)",
            description:
              "Evaluasi hak akses bertingkat berbasis pola wildcard (*, sys.*, domain.*, mailbox.*).",
            backHref: "/admin/mail/domains",
          }}
        />

        <div className="w-full overflow-hidden rounded-xl border border-subtle bg-surface shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-subtle bg-elevated text-xs uppercase text-secondary">
              <tr>
                <th className="px-5 py-3">Kode Peran</th>
                <th className="px-5 py-3">Scope</th>
                <th className="px-5 py-3">Pattern Izin</th>
                <th className="px-5 py-3">Deskripsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {BUILTIN_ROLES.map((r) => (
                <tr key={r.code} className="hover:bg-elevated">
                  <td className="flex items-center gap-2 px-5 py-3.5 font-mono text-xs font-semibold text-primary">
                    <Key className="h-3.5 w-3.5 text-accent" />
                    {r.code}
                  </td>
                  <td className="px-5 py-3.5 text-xs uppercase text-secondary">{r.scope}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-accent">{r.pattern}</td>
                  <td className="px-5 py-3.5 text-xs text-secondary">{r.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
