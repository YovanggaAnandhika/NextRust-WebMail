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
    <div className="w-full space-y-4">
      <div className="flex w-full flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{domain.name}</h1>
          <p className="text-sm text-slate-500">
            Salin record di bawah ke Cloudflare DNS (pastikan Proxy status OFF / DNS Only untuk mail).
          </p>
        </div>

        <form action={verifyDomainDnsAction.bind(null, domain.id)}>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <RefreshCw className="h-4 w-4" />
            Verifikasi DNS Live
          </button>
        </form>
      </div>

      <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
            <tr>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Name / Host</th>
              <th className="px-4 py-3">Content / Value</th>
              <th className="px-4 py-3">Proxy</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {domain.dnsRecords.map((rec) => (
              <tr key={rec.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">
                  {rec.recordType}
                  {rec.priority > 0 ? ` (${rec.priority})` : ""}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{rec.hostName}</td>
                <td className="max-w-md break-all px-4 py-3 font-mono text-xs">
                  {rec.recordValue}
                </td>
                <td className="px-4 py-3 text-xs">
                  {rec.proxied ? "Proxied" : "DNS Only (Grey Cloud)"}
                </td>
                <td className="px-4 py-3">
                  {rec.isVerified ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" />
                      Valid
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600">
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
