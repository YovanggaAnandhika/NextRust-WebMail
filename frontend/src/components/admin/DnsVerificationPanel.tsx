"use client";

import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { useMemo } from "react";
import { DomainDetailModel, DomainItemData } from "@/lib/models/DomainModel";
import { verifyDomainDnsAction } from "@/lib/actions/domains";
import { PageHeader } from "@/components/ui/PageHeader";

interface DnsVerificationPanelProps {
  model: DomainDetailModel | { domain: DomainItemData };
}

export function DnsVerificationPanel({ model }: DnsVerificationPanelProps) {
  const vm = useMemo(
    () =>
      model instanceof DomainDetailModel
        ? model
        : new DomainDetailModel(model.domain),
    [model],
  );
  const { domain } = vm;

  return (
    <div className="w-full space-y-4">
      <PageHeader
        model={{
          breadcrumbs: [
            { label: "Admin Console", href: "/admin/mail/domains" },
            { label: "Domain & DNS", href: "/admin/mail/domains" },
            { label: domain.name },
          ],
          title: domain.name,
          description:
            "Salin record DNS di bawah ke penyedia DNS domain Anda (pastikan Proxy OFF / DNS Only untuk mail host).",
          backHref: "/admin/mail/domains",
        }}
        actions={
          <form action={verifyDomainDnsAction.bind(null, domain.id)}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition hover:opacity-90"
            >
              <RefreshCw className="h-4 w-4" />
              Verifikasi DNS Live
            </button>
          </form>
        }
      />

      <div className="glass-panel w-full overflow-x-auto rounded-2xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-subtle bg-elevated text-xs uppercase text-secondary">
            <tr>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Name / Host</th>
              <th className="px-5 py-3">Content / Value</th>
              <th className="px-5 py-3">Proxy</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {domain.dnsRecords.map((rec) => (
              <tr key={rec.id} className="hover:bg-elevated">
                <td className="px-5 py-3.5 font-mono text-xs font-semibold text-primary">
                  {rec.recordType}
                  {rec.priority > 0 ? ` (${rec.priority})` : ""}
                </td>
                <td className="px-5 py-3.5 font-mono text-xs text-primary">{rec.hostName}</td>
                <td className="max-w-md break-all px-5 py-3.5 font-mono text-xs text-secondary">
                  {rec.recordValue}
                </td>
                <td className="px-5 py-3.5 text-xs text-secondary">
                  {rec.proxied ? "Proxied" : "DNS Only (Grey Cloud)"}
                </td>
                <td className="px-5 py-3.5">
                  {rec.isVerified ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                      <CheckCircle2 className="h-4 w-4" />
                      Valid
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-danger">
                      <XCircle className="h-4 w-4" />
                      Belum Terdeteksi
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
