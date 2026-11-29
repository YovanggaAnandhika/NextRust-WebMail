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
    <div className="w-full space-y-4">
      <div className="flex w-full items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Domain & DNS Cloudflare</h1>
          <p className="text-sm text-slate-500">
            Kelola domain mail server, record MX/SPF/DKIM/DMARC, dan verifikasi DNS.
          </p>
        </div>
        <Link
          href="/apps/domains/create"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Domain
        </Link>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
            <tr>
              <th className="px-4 py-3">Domain</th>
              <th className="px-4 py-3">Mail Host</th>
              <th className="px-4 py-3">Status DNS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {vm.items.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-slate-500">
                  Belum ada domain terdaftar.
                </td>
              </tr>
            ) : (
              vm.items.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => router.push(`/apps/domains/${d.id}`)}
                  className="cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <td className="px-4 py-3 font-medium">{d.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{d.mailHost}</td>
                  <td className="px-4 py-3">
                    {d.isVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Terverifikasi
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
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
