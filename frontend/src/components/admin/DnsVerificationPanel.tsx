"use client";

import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { useMemo } from "react";
import { DomainDetailModel, DomainItemData } from "@/lib/models/DomainModel";
import { verifyDomainDnsAction } from "@/lib/actions/domains";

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
    <div className="w-full space-y-5">
      <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-xl border border-subtle bg-surface px-5 py-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-primary">{domain.name}</h1>
          <p className="text-xs text-secondary">
            Salin record di bawah ke Cloudflare DNS (pastikan Proxy status OFF / DNS Only untuk mail).
          </p>
        </div>

        <form action={verifyDomainDnsAction.bind(null, domain.id)}>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition hover:opacity-90"
          >
            <RefreshCw className="h-4 w-4" />
            Verifikasi DNS Live
          </button>
        </form>
      </div>

      <div className="w-full overflow-x-auto rounded-xl border border-subtle bg-surface shadow-sm">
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
