"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { DomainItemData, DomainListModel } from "@/lib/models/DomainModel";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginationBar } from "@/components/ui/PaginationBar";

interface DomainTableProps {
  model: DomainListModel | { items: DomainItemData[]; total: number; page?: number; perPage?: number };
}

export function DomainTable({ model }: DomainTableProps) {
  const vm = useMemo(
    () =>
      model instanceof DomainListModel
        ? model
        : new DomainListModel(model.items, model.total, model.page, model.perPage),
    [model],
  );
  const router = useRouter();
  const [query, setQuery] = useState("");

  const filtered = query.trim()
    ? vm.items.filter((d) => d.name.toLowerCase().includes(query.toLowerCase()))
    : vm.items;

  return (
    <div className="w-full">
      <PageHeader
        model={{
          breadcrumbs: [
            { label: "Admin Console", href: "/apps/domains" },
            { label: "Domain & DNS" },
          ],
          title: "Domain & DNS",
          description: "Kelola domain mail server, record MX/SPF/DKIM/DMARC, dan verifikasi DNS.",
          backHref: "/inbox",
        }}
        actions={
          <Link
            href="/apps/domains/create"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Tambah Domain
          </Link>
        }
      />

      <div className="flex w-full items-center border-b border-subtle px-6 py-3">
        <div className="flex w-full max-w-md items-center rounded-full border border-subtle bg-surface px-3.5 py-2">
          <Search className="mr-2 h-4 w-4 text-secondary" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama domain..."
            className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
          />
        </div>
      </div>

      <div className="glass-panel w-full overflow-hidden rounded-none border-x-0 border-t-0 shadow-none">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-subtle bg-elevated text-xs uppercase text-secondary">
            <tr>
              <th className="px-5 py-3">Domain</th>
              <th className="px-5 py-3">Mail Host</th>
              <th className="px-5 py-3">Status DNS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-5 py-10 text-center text-secondary">
                  Belum ada domain terdaftar.
                </td>
              </tr>
            ) : (
              filtered.map((d) => (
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

        <PaginationBar
          model={{
            page: vm.page,
            perPage: vm.perPage,
            total: vm.total,
            basePath: "/apps/domains",
          }}
        />
      </div>
    </div>
  );
}
