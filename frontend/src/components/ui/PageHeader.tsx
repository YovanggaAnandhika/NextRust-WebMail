"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { PageHeaderModel, PageHeaderParams } from "@/lib/models/PageHeaderModel";

interface PageHeaderProps {
  model: PageHeaderModel | PageHeaderParams;
  actions?: React.ReactNode;
}

export function PageHeader({ model, actions }: PageHeaderProps) {
  const vm = useMemo(
    () => (model instanceof PageHeaderModel ? model : new PageHeaderModel(model)),
    [model],
  );
  const router = useRouter();

  return (
    <div className="w-full space-y-2 border-b border-subtle px-6 py-4">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs">
        {vm.breadcrumbs.map((crumb, idx) => {
          const isLast = idx === vm.breadcrumbs.length - 1;
          return (
            <span key={crumb.label} className="inline-flex items-center gap-1.5">
              {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-secondary" />}
              {crumb.href && !isLast ? (
                <Link
                  href={crumb.href}
                  className="font-medium text-secondary transition hover:text-primary"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className={isLast ? "font-semibold text-primary" : "text-secondary"}>
                  {crumb.label}
                </span>
              )}
            </span>
          );
        })}
      </nav>

      <div className="flex w-full flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => (vm.backHref ? router.push(vm.backHref) : router.back())}
            title="Kembali"
            aria-label="Kembali"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-subtle bg-surface text-primary transition hover:bg-elevated"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold leading-tight text-primary">{vm.title}</h1>
            <p className="text-xs text-secondary">{vm.description}</p>
          </div>
        </div>

        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
