"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, Search, Settings, SlidersHorizontal } from "lucide-react";
import { ThemeToggle } from "@/contexts/ThemeProvider";
import { NavbarUserMenu } from "@/components/layout/NavbarUserMenu";
import { ShellSidebar } from "@/components/layout/ShellSidebar";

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
    router.push(q ? `/mail/folders/inbox?q=${encodeURIComponent(q)}` : "/mail/folders/inbox");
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
                href="/mail/settings/general"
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
        <ShellSidebar
          brandTitle={brandTitle}
          brandIcon={brandIcon}
          activeKey={activeKey}
          groups={groups}
          cta={cta}
          footer={footer}
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />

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
