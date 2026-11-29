"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, Search, Settings, SlidersHorizontal, X } from "lucide-react";
import { ThemeToggle } from "@/contexts/ThemeProvider";
import { NavbarUserMenu } from "@/components/layout/NavbarUserMenu";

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

interface AppShellFrameProps {
  mode: "mail" | "admin";
  brandTitle: string;
  brandSubtitle: string;
  brandHref: string;
  brandIcon: React.ReactNode;
  activeKey: string;
  groups: ShellNavGroup[];
  cta?: { label: string; href: string; icon: React.ReactNode };
  footer?: React.ReactNode;
  navbarSearch?: boolean;
  navbarExtra?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShellFrame({
  mode,
  brandTitle,
  brandSubtitle,
  brandHref,
  brandIcon,
  activeKey,
  groups,
  cta,
  footer,
  navbarSearch = false,
  navbarExtra,
  children,
}: AppShellFrameProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navQuery, setNavQuery] = useState("");
  const router = useRouter();

  const handleNavbarSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = navQuery.trim();
    router.push(q ? `/inbox?q=${encodeURIComponent(q)}` : "/inbox");
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden text-primary">
      <header className="glass-navbar z-30 flex h-16 w-full shrink-0 items-center justify-between gap-2 px-3 sm:gap-4 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex shrink-0 items-center gap-2 sm:gap-3 md:w-64">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 768) {
                  setMobileOpen((prev) => !prev);
                } else {
                  setCollapsed((prev) => !prev);
                }
              }}
              title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
              aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-secondary hover:bg-elevated hover:text-primary active:scale-95"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>

            <Link href={brandHref} className="flex items-center gap-2 sm:gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm">
                {brandIcon}
              </div>
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold tracking-tight sm:text-base">
                  {brandTitle}
                </span>
                <span className="hidden truncate text-[10px] leading-none text-secondary sm:block">
                  {brandSubtitle}
                </span>
              </div>
            </Link>
          </div>

          {navbarSearch && (
            <form
              onSubmit={handleNavbarSearch}
              className="hidden w-[520px] max-w-2xl items-center rounded-full border border-subtle bg-elevated px-4 py-2 focus-within:border-accent focus-within:bg-surface focus-within:ring-2 focus-within:ring-accent/15 md:flex"
            >
              <Search className="mr-3 h-4 w-4 shrink-0 text-secondary" strokeWidth={1.75} />
              <input
                type="text"
                value={navQuery}
                onChange={(e) => setNavQuery(e.target.value)}
                placeholder="Telusuri email"
                className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
              />
              <button
                type="submit"
                title="Opsi penelusuran"
                aria-label="Opsi penelusuran"
                className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-secondary hover:bg-muted hover:text-primary"
              >
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </form>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div className="hidden items-center gap-2 sm:flex">
            {navbarExtra}
            {mode === "mail" && (
              <Link
                href="/settings/general"
                title="Pengaturan"
                aria-label="Pengaturan"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-elevated text-secondary transition hover:bg-muted hover:text-primary active:scale-95"
              >
                <Settings className="h-4 w-4" strokeWidth={1.75} />
              </Link>
            )}
          </div>
          <ThemeToggle />
          <NavbarUserMenu mode={mode} />
        </div>
      </header>

      <div className="relative flex min-h-0 w-full flex-1 overflow-hidden">
        {mobileOpen && (
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setMobileOpen(false)}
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
                onClick={() => setMobileOpen(false)}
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
                onClick={() => setMobileOpen(false)}
                title={cta.label}
                className={`flex items-center justify-center gap-2 rounded-2xl bg-accent font-semibold text-accent-foreground shadow-sm hover:opacity-95 active:scale-[0.98] ${
                  collapsed ? "md:h-11 md:w-full w-full px-4 py-3 text-sm md:p-0" : "w-full px-4 py-3 text-sm"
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
                        onClick={() => setMobileOpen(false)}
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

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <main className="flex min-h-0 flex-1 w-full flex-col overflow-y-auto overflow-x-hidden">
            {children}
          </main>
          <footer className="glass-navbar z-20 flex h-12 shrink-0 items-center justify-between gap-4 whitespace-nowrap border-t border-subtle px-4 text-xs text-secondary sm:px-6">
            <span className="truncate font-medium">DKAMAIL</span>
            <span className="shrink-0">&copy; {new Date().getFullYear()} DKA</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
