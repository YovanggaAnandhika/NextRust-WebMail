import Link from "next/link";
import {
  Inbox,
  Send,
  FileText,
  AlertOctagon,
  Trash2,
  PenSquare,
  Shield,
  LogOut,
  Mail,
  Settings,
  Search,
  HardDrive,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";
import { ThemeToggle } from "@/contexts/ThemeProvider";

interface MailShellProps {
  activeFolder: string;
  children: React.ReactNode;
}

const FOLDER_ITEMS = [
  { slug: "inbox", label: "Kotak Masuk", href: "/inbox", icon: Inbox },
  { slug: "sent", label: "Terkirim", href: "/sent", icon: Send },
  { slug: "drafts", label: "Draf", href: "/drafts", icon: FileText },
  { slug: "spam", label: "Spam", href: "/spam", icon: AlertOctagon },
  { slug: "trash", label: "Sampah", href: "/trash", icon: Trash2 },
];

export function MailShell({ activeFolder, children }: MailShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-app text-primary">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-4 border-b border-subtle bg-surface px-5">
        <div className="flex items-center gap-3">
          <Link href="/inbox" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm">
              <Mail className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight">DKAMAIL</span>
          </Link>
        </div>

        <div className="hidden max-w-xl flex-1 items-center rounded-xl border border-subtle bg-elevated px-3.5 py-2 md:flex">
          <Search className="mr-2.5 h-4 w-4 text-secondary" />
          <input
            type="text"
            placeholder="Telusuri email, pengirim, atau subjek..."
            className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
          />
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/settings/app-passwords"
            title="Pengaturan"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-elevated text-secondary transition hover:bg-muted hover:text-primary"
          >
            <Settings className="h-4 w-4" />
          </Link>
          <Link
            href="/apps/domains"
            title="Admin Console"
            className="flex h-9 items-center gap-1.5 rounded-full border border-subtle bg-elevated px-3 text-xs font-medium text-primary transition hover:bg-muted"
          >
            <Shield className="h-3.5 w-3.5 text-accent" />
            <span className="hidden sm:inline">Admin</span>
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
            <Link
              href="/compose"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-sm transition hover:opacity-90"
            >
              <PenSquare className="h-4 w-4" />
              Tulis Email
            </Link>

            <div>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                Folder
              </p>
              <nav className="space-y-1">
                {FOLDER_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeFolder === item.slug;
                  return (
                    <Link
                      key={item.slug}
                      href={item.href}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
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
            </div>
          </div>

          <div className="rounded-xl border border-subtle bg-elevated p-3.5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-primary">
                <HardDrive className="h-3.5 w-3.5 text-secondary" />
                Penyimpanan
              </span>
              <span className="text-secondary">0%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full w-1 rounded-full bg-accent" />
            </div>
            <p className="mt-1.5 text-[11px] text-secondary">0 MB dari 5 GB terpakai</p>
          </div>
        </aside>

        <main className="flex-1 w-full overflow-x-hidden p-6">{children}</main>
      </div>
    </div>
  );
}
