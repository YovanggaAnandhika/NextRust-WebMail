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
import { ThemeToggle } from "@/contexts/ThemeProvider";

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
    <div className="flex min-h-screen w-full bg-app text-primary">
      <aside className="flex w-64 shrink-0 flex-col border-r border-subtle bg-surface p-4">
        <div className="mb-6 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Mail className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight">DKAMAIL</span>
          </div>
          <ThemeToggle />
        </div>

        <Link
          href="/compose"
          className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-sm transition hover:opacity-90"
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
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-secondary hover:bg-elevated hover:text-primary"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 space-y-1 border-t border-subtle pt-4">
          <Link
            href="/settings/app-passwords"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-secondary transition hover:bg-elevated hover:text-primary"
          >
            <KeyRound className="h-4 w-4" />
            App Passwords
          </Link>
          <Link
            href="/apps/domains"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-secondary transition hover:bg-elevated hover:text-primary"
          >
            <Shield className="h-4 w-4" />
            Admin Console
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-danger transition hover:bg-danger-soft"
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
