import { AdminShell } from "@/components/layout/AdminShell";
import { CertificateForm } from "@/components/admin/CertificateForm";
import { fetchCertificates } from "@/lib/queries/adminOps";
import { CheckCircle2, Lock } from "lucide-react";

export default async function AdminCertificatesPage() {
  const certs = await fetchCertificates();

  return (
    <AdminShell activeMenu="certificates">
      <div className="glass-panel min-h-full w-full divide-y divide-subtle rounded-none border-x-0 border-t-0 shadow-none">
        <div className="px-6 py-5">
          <h1 className="text-base font-semibold text-primary">Sertifikat SSL/TLS Mail Server</h1>
          <p className="mt-1 text-xs text-secondary">
            Digunakan oleh SMTPS (465), IMAPS (993), dan STARTTLS (25/587/143).
          </p>
        </div>

        <CertificateForm />

        <div className="divide-y divide-subtle">
          {certs.length === 0 ? (
            <p className="px-6 py-5 text-sm text-secondary">
              Belum ada sertifikat kustom; server memakai sertifikat self-signed otomatis.
            </p>
          ) : (
            certs.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <Lock className="h-4 w-4 text-secondary" strokeWidth={1.75} />
                  <div>
                    <p className="font-mono text-sm font-medium text-primary">{c.commonName}</p>
                    <p className="text-xs text-secondary">
                      {c.expiresAt ? `Kedaluwarsa ${new Date(c.expiresAt).toLocaleDateString("id-ID")}` : "Aktif"}
                    </p>
                  </div>
                </div>
                {c.isActive && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-[11px] font-medium text-success">
                    <CheckCircle2 className="h-3 w-3" /> Aktif
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}
