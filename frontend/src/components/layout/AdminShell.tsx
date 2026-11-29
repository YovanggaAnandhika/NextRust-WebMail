import Link from "next/link";
import { Globe, Activity, ArrowLeft, Shield } from "lucide-react";
import { ThemeToggle } from "@/contexts/ThemeProvider";

interface AdminShellProps {
  activeMenu: "domains" | "queue";
  children: React.ReactNode;
}

export function AdminShell({ activeMenu, children }: AdminShellProps) {
  return (
    <div className="flex min-h-screen w-full bg-app text-primary">
      <aside className="flex w-64 shrink-0 flex-col border-r border-subtle bg-surface p-4">
        <div className="mb-6 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Shield className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight">DKAMAIL Admin</span>
          </div>
          <ThemeToggle />
        </div>

        <nav className="flex-1 space-y-1">
          <Link
            href="/apps/domains"
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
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
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              activeMenu === "queue"
                ? "bg-accent-soft text-accent"
                : "text-secondary hover:bg-elevated hover:text-primary"
            }`}
          >
            <Activity className="h-4 w-4" />
            Antrean SMTP Outbound
          </Link>
        </nav>

        <div className="mt-6 border-t border-subtle pt-4">
          <Link
            href="/inbox"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-secondary transition hover:bg-elevated hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Webmail
          </Link>
        </div>
      </aside>

      <main className="flex-1 w-full overflow-x-hidden p-6">{children}</main>
    </div>
  );
}
