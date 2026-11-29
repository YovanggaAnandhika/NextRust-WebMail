import Link from "next/link";
import { Globe, Activity, Shield, Users, Key } from "lucide-react";
import { ThemeToggle } from "@/contexts/ThemeProvider";
import { NavbarUserMenu } from "@/components/layout/NavbarUserMenu";

interface AdminShellProps {
  activeMenu: "domains" | "queue" | "mailboxes" | "access";
  children: React.ReactNode;
}

const INFRA_ITEMS = [
  {
    key: "domains",
    label: "Domain & DNS",
    desc: "Cloudflare MX, SPF, DKIM",
    href: "/apps/domains",
    icon: Globe,
  },
  {
    key: "queue",
    label: "Antrean SMTP",
    desc: "Log relay & status MX",
    href: "/apps/queue",
    icon: Activity,
  },
];

const ACCESS_ITEMS = [
  {
    key: "mailboxes",
    label: "Mailbox & Kuota",
    desc: "Alamat email & alias",
    href: "/apps/mailboxes",
    icon: Users,
  },
  {
    key: "access",
    label: "Peran & Izin",
    desc: "RBAC wildcard policy",
    href: "/apps/access",
    icon: Key,
  },
];

export function AdminShell({ activeMenu, children }: AdminShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-app text-primary">
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-4 border-b border-subtle bg-surface px-5">
        <Link href="/apps/domains" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight">DKAMAIL Admin</span>
            <span className="block text-[10px] leading-none text-secondary">
              Mail Server Console
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <NavbarUserMenu mode="admin" />
        </div>
      </header>

      <div className="flex flex-1 w-full">
        <aside className="flex w-72 shrink-0 flex-col gap-6 border-r border-subtle bg-surface p-4">
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Infrastruktur Mail
            </p>
            <nav className="space-y-1">
              {INFRA_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeMenu === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                      active ? "bg-accent-soft text-accent" : "text-primary hover:bg-elevated"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium leading-tight">{item.label}</div>
                      <div className="truncate text-[11px] text-secondary">{item.desc}</div>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Akses & Identitas
            </p>
            <nav className="space-y-1">
              {ACCESS_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeMenu === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                      active ? "bg-accent-soft text-accent" : "text-primary hover:bg-elevated"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium leading-tight">{item.label}</div>
                      <div className="truncate text-[11px] text-secondary">{item.desc}</div>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        <main className="flex-1 w-full overflow-x-hidden p-6">{children}</main>
      </div>
    </div>
  );
}
