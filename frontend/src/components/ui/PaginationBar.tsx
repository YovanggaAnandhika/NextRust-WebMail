"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { PaginationModel, PaginationParams } from "@/lib/models/PaginationModel";

interface PaginationBarProps {
  model: PaginationModel | PaginationParams;
}

export function PaginationBar({ model }: PaginationBarProps) {
  const vm = useMemo(
    () => (model instanceof PaginationModel ? model : new PaginationModel(model)),
    [model],
  );

  if (vm.total === 0) {
    return null;
  }

  const hasPrev = vm.page > 1;
  const hasNext = vm.page < vm.totalPages;

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-subtle px-4 py-3 text-xs text-secondary">
      <span>
        Menampilkan <strong className="text-primary">{vm.startItem}–{vm.endItem}</strong> dari{" "}
        <strong className="text-primary">{vm.total}</strong> data
      </span>

      <div className="flex items-center gap-2">
        <span className="px-2 text-xs">
          Halaman <strong className="text-primary">{vm.page}</strong> / {vm.totalPages}
        </span>

        {hasPrev ? (
          <Link
            href={vm.pageHref(vm.page - 1)}
            title="Halaman sebelumnya"
            aria-label="Halaman sebelumnya"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-subtle bg-elevated text-primary hover:bg-muted active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-subtle bg-elevated text-secondary opacity-40">
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </span>
        )}

        {hasNext ? (
          <Link
            href={vm.pageHref(vm.page + 1)}
            title="Halaman berikutnya"
            aria-label="Halaman berikutnya"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-subtle bg-elevated text-primary hover:bg-muted active:scale-95"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-subtle bg-elevated text-secondary opacity-40">
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </span>
        )}
      </div>
    </div>
  );
}
