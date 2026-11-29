import Link from "next/link";
import { Globe, Activity, ArrowLeft, Shield } from "lucide-react";

interface AdminShellProps {
  activeMenu: "domains" | "queue";
  children: React.ReactNode;
}

export function AdminShell({ activeMenu, children }: AdminShellProps) {
  return (
    <div className="flex min-h-screen w-full bg-slate-50 dark:bg-slate-950">
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <Shield className="h-6 w-6 text-indigo-600" />
          <span className="text-lg font-bold tracking-tight">DKAMAIL Admin</span>
        </div>

        <nav className="flex-1 space-y-1">
          <Link
            href="/apps/domains"
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              activeMenu === "domains"
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Globe className="h-4 w-4" />
            Domain & DNS Cloudflare
          </Link>

          <Link
            href="/apps/queue"
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              activeMenu === "queue"
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Activity className="h-4 w-4" />
            Antrean SMTP Outbound
          </Link>
        </nav>

        <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
          <Link
            href="/inbox"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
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
