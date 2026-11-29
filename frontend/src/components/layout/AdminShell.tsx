import Link from "next/link";
import { Globe, Activity, ArrowLeft, Shield, Mail } from "lucide-react";
import { ThemeToggle } from "@/contexts/ThemeProvider";
import { logoutAction } from "@/lib/actions/auth";
import { LogOut } from "lucide-react";

interface AdminShellProps {
  activeMenu: "domains" | "queue";
  children: React.ReactNode;
}

export function AdminShell({ activeMenu, children }: AdminShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-app text-primary">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-4 border-b border-subtle bg-surface px-5">
        <div className="flex items-center gap-3">
          <Link href="/apps/domains" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">DKAMAIL</span>
              <span className="ml-2 rounded-md bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                Admin
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/inbox"
            className="flex h-9 items-center gap-1.5 rounded-full border border-subtle bg-elevated px-3 text-xs font-medium text-primary transition hover:bg-muted"
          >
            <Mail className="h-3.5 w-3.5 text-accent" />
            <span>Webmail</span>
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Keluar"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-elevated text-danger transition hover:bg-danger-soft"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </header>

      {/* Workspace Body: Sidebar + Main */}
      <div className="flex flex-1 w-full">
        <aside className="flex w-64 shrink-0 flex-col justify-between border-r border-subtle bg-surface p-4">
          <div className="space-y-6">
            <div>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                Infrastruktur Mail
              </p>
              <nav className="space-y-1">
                <Link
                  href="/apps/domains"
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    activeMenu === "domains"
                      ? "bg-accent-soft text-accent"
                      : "text-secondary hover:bg-elevated hover:text-primary"
                  }`}
                >
                  <Globe className="h-4 w-4" />
                  Domain & DNS Cloudflare
                </Link>

                <Link
                  href="/apps/queue"
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    activeMenu === "queue"
                      ? "bg-accent-soft text-accent"
                      : "text-secondary hover:bg-elevated hover:text-primary"
                  }`}
                >
                  <Activity className="h-4 w-4" />
                  Antrean SMTP Outbound
                </Link>
              </nav>
            </div>
          </div>

          <Link
            href="/inbox"
            className="flex items-center gap-2 rounded-xl border border-subtle bg-elevated px-3 py-2.5 text-sm font-medium text-secondary transition hover:bg-muted hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Webmail
          </Link>
        </aside>

        <main className="flex-1 w-full overflow-x-hidden p-6">{children}</main>
      </div>
    </div>
  );
}
