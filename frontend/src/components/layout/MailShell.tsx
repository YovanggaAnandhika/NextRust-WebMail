import Link from "next/link";
import {
  Inbox,
  Send,
  FileText,
  AlertOctagon,
  Trash2,
  PenSquare,
  KeyRound,
  Shield,
  LogOut,
  Mail,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";

interface MailShellProps {
  activeFolder: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { slug: "inbox", label: "Kotak Masuk", href: "/inbox", icon: Inbox },
  { slug: "sent", label: "Terkirim", href: "/sent", icon: Send },
  { slug: "drafts", label: "Draf", href: "/drafts", icon: FileText },
  { slug: "spam", label: "Spam", href: "/spam", icon: AlertOctagon },
  { slug: "trash", label: "Sampah", href: "/trash", icon: Trash2 },
];

export function MailShell({ activeFolder, children }: MailShellProps) {
  return (
    <div className="flex min-h-screen w-full bg-slate-50 dark:bg-slate-950">
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <Mail className="h-6 w-6 text-blue-600" />
          <span className="text-lg font-bold tracking-tight">DKAMAIL</span>
        </div>

        <Link
          href="/compose"
          className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <PenSquare className="h-4 w-4" />
          Tulis Email
        </Link>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeFolder === item.slug;
            return (
              <Link
                key={item.slug}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 space-y-1 border-t border-slate-200 pt-4 dark:border-slate-800">
          <Link
            href="/settings/app-passwords"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <KeyRound className="h-4 w-4" />
            App Passwords (SMTP/IMAP)
          </Link>
          <Link
            href="/apps/domains"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <Shield className="h-4 w-4" />
            Admin Console
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 w-full overflow-x-hidden p-6">{children}</main>
    </div>
  );
}
