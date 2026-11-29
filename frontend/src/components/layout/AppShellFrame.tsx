"use client";

import { useState } from "react";
import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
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

  return (
    <div className="flex min-h-screen w-full flex-col text-primary">
      <header className="glass-navbar sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-3">
          <Link href={brandHref} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm">
              {brandIcon}
            </div>
            <div>
              <span className="text-base font-bold tracking-tight">{brandTitle}</span>
              <span className="block text-[10px] leading-none text-secondary">
                {brandSubtitle}
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg border border-subtle bg-elevated text-secondary hover:bg-muted hover:text-primary active:scale-95"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {navbarSearch && (
          <div className="hidden max-w-xl flex-1 items-center rounded-xl border border-subtle bg-elevated px-3.5 py-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15 md:flex">
            <Search className="mr-2.5 h-4 w-4 text-secondary" strokeWidth={1.75} />
            <input
              type="text"
              placeholder="Telusuri email, pengirim, atau subjek..."
              className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
            />
          </div>
        )}

        <div className="flex items-center gap-2.5">
          {navbarExtra}
          <ThemeToggle />
          <NavbarUserMenu mode={mode} />
        </div>
      </header>

      <div className="flex flex-1 w-full">
        <aside
          className={`glass-panel flex shrink-0 flex-col justify-between border-y-0 border-l-0 transition-all duration-200 ${
            collapsed ? "w-[76px] px-2.5 py-4" : "w-72 p-4"
          }`}
        >
          <div className="space-y-6">
            {cta && (
              <Link
                href={cta.href}
                title={cta.label}
                className={`flex items-center justify-center gap-2 rounded-xl bg-accent font-semibold text-accent-foreground shadow-sm hover:opacity-95 active:scale-[0.98] ${
                  collapsed ? "h-11 w-full" : "w-full px-4 py-3 text-sm"
                }`}
              >
                {cta.icon}
                {!collapsed && <span>{cta.label}</span>}
              </Link>
            )}

            {groups.map((group) => (
              <div key={group.title}>
                {!collapsed && (
                  <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                    {group.title}
                  </p>
                )}
                <nav className="space-y-1.5">
                  {group.items.map((item) => {
                    const active = activeKey === item.key;
                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        title={collapsed ? `${item.label} — ${item.desc}` : undefined}
                        className={`group flex items-center rounded-xl transition-all duration-200 ${
                          collapsed ? "justify-center p-1.5" : "gap-3 px-2.5 py-2"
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
                        {!collapsed && (
                          <div className="min-w-0">
                            <div className="text-sm font-medium leading-tight">{item.label}</div>
                            <div className="truncate text-[11px] text-secondary">{item.desc}</div>
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>

          {!collapsed && footer}
        </aside>

        <main className="flex-1 w-full overflow-x-hidden p-6">{children}</main>
      </div>
    </div>
  );
}
