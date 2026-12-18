import Link from "next/link";
import { X } from "lucide-react";

export interface ShellNavItem {
  key: string;
  label: string;
  desc: string;
  href: string;
  icon: React.ReactNode;
}

export interface ShellNavGroup {
  title: string;
  items: ShellNavItem[];
}

interface ShellSidebarProps {
  brandTitle: string;
  brandIcon: React.ReactNode;
  activeKey: string;
  groups: ShellNavGroup[];
  cta?: { label: string; href: string; icon: React.ReactNode };
  footer?: React.ReactNode;
  collapsed: boolean;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function ShellSidebar({
  brandTitle,
  brandIcon,
  activeKey,
  groups,
  cta,
  footer,
  collapsed,
  mobileOpen,
  onMobileClose,
}: ShellSidebarProps) {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={onMobileClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
        />
      )}
      <aside
        className={`glass-panel shrink-0 flex-col justify-between overflow-y-auto transition-all duration-200 ${
          mobileOpen
            ? "fixed inset-y-0 left-0 z-50 flex w-72 rounded-none border-y-0 border-l-0 p-4 shadow-2xl md:static md:inset-auto md:z-auto md:h-full md:shadow-none"
            : "hidden md:flex md:h-full md:border-y-0 md:border-l-0"
        } ${collapsed ? "md:w-[76px] md:px-2.5 md:py-4" : "md:w-72 md:p-4"}`}
      >
        <div>
          <div className="mb-5 flex items-center justify-between md:hidden">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                {brandIcon}
              </div>
              <span className="text-sm font-bold tracking-tight">{brandTitle}</span>
            </div>
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Tutup sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
          <div className="space-y-6">
            {cta && (
              <Link
                href={cta.href}
                onClick={onMobileClose}
                title={cta.label}
                className={`flex items-center justify-center gap-2 rounded-2xl bg-accent font-semibold text-accent-foreground shadow-sm hover:opacity-95 active:scale-[0.98] ${
                  collapsed
                    ? "md:h-11 md:w-full w-full px-4 py-3 text-sm md:p-0"
                    : "w-full px-4 py-3 text-sm"
                }`}
              >
                {cta.icon}
                <span className={collapsed ? "md:hidden" : ""}>{cta.label}</span>
              </Link>
            )}

            {groups.map((group) => (
              <div key={group.title}>
                <p
                  className={`mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-secondary ${
                    collapsed ? "md:hidden" : ""
                  }`}
                >
                  {group.title}
                </p>
                <nav className="space-y-1.5">
                  {group.items.map((item) => {
                    const active = activeKey === item.key;
                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        onClick={onMobileClose}
                        title={collapsed ? `${item.label} — ${item.desc}` : undefined}
                        className={`group flex items-center rounded-xl transition-all duration-200 ${
                          collapsed
                            ? "gap-3 px-2.5 py-2 md:justify-center md:p-1.5"
                            : "gap-3 px-2.5 py-2"
                        } ${
                          active
                            ? "glass-active text-accent"
                            : "border border-transparent text-primary hover:bg-elevated/80"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                            active
                              ? "bg-accent text-accent-foreground shadow-sm"
                              : "bg-elevated text-secondary group-hover:bg-muted group-hover:text-primary"
                          }`}
                        >
                          {item.icon}
                        </span>
                        <div className={`min-w-0 ${collapsed ? "md:hidden" : ""}`}>
                          <div className="text-sm font-medium leading-tight">{item.label}</div>
                          <div className="truncate text-[11px] text-secondary">{item.desc}</div>
                        </div>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>
        <div className={collapsed ? "md:hidden" : ""}>{footer}</div>
      </aside>
    </>
  );
}
