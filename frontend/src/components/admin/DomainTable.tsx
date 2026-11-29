"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Plus } from "lucide-react";
import { useMemo } from "react";
import { DomainItemData, DomainListModel } from "@/lib/models/DomainModel";

interface DomainTableProps {
  model: DomainListModel | { items: DomainItemData[]; total: number };
}

export function DomainTable({ model }: DomainTableProps) {
  const vm = useMemo(
    () =>
      model instanceof DomainListModel
        ? model
        : new DomainListModel(model.items, model.total),
    [model],
  );
  const router = useRouter();

  return (
    <div className="w-full space-y-5">
      <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-xl border border-subtle bg-surface px-5 py-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-primary">Domain & DNS Cloudflare</h1>
          <p className="text-xs text-secondary">
            Kelola domain mail server, record MX/SPF/DKIM/DMARC, dan verifikasi DNS.
          </p>
        </div>
        <Link
          href="/apps/domains/create"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Tambah Domain
        </Link>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-subtle bg-surface shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-subtle bg-elevated text-xs uppercase text-secondary">
            <tr>
              <th className="px-5 py-3">Domain</th>
              <th className="px-5 py-3">Mail Host</th>
              <th className="px-5 py-3">Status DNS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {vm.items.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-5 py-10 text-center text-secondary">
                  Belum ada domain terdaftar.
                </td>
              </tr>
            ) : (
              vm.items.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => router.push(`/apps/domains/${d.id}`)}
                  className="cursor-pointer transition hover:bg-elevated"
                >
                  <td className="px-5 py-3.5 font-medium text-primary">{d.name}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-secondary">{d.mailHost}</td>
                  <td className="px-5 py-3.5">
                    {d.isVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Terverifikasi
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning">
                        <Clock className="h-3.5 w-3.5" />
                        Menunggu DNS
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
