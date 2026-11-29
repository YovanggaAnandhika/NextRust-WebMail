import Link from "next/link";
import {
  Inbox,
  Star,
  Send,
  FileText,
  AlertOctagon,
  Trash2,
  PenSquare,
  Mail,
  Search,
  HardDrive,
  Users,
  Bell,
} from "lucide-react";
import { ThemeToggle } from "@/contexts/ThemeProvider";
import { NavbarUserMenu } from "@/components/layout/NavbarUserMenu";

interface MailShellProps {
  activeFolder: string;
  children: React.ReactNode;
}

const MAILBOX_ITEMS = [
  { slug: "inbox", label: "Kotak Masuk", desc: "Pesan masuk utama", href: "/inbox", icon: Inbox },
  { slug: "starred", label: "Berbintang", desc: "Ditandai penting", href: "/starred", icon: Star },
  { slug: "sent", label: "Terkirim", desc: "Riwayat email keluar", href: "/sent", icon: Send },
  { slug: "drafts", label: "Draf", desc: "Konsep tersimpan", href: "/drafts", icon: FileText },
];

const SECURITY_ITEMS = [
  { slug: "spam", label: "Spam", desc: "Pesan mencurigakan", href: "/spam", icon: AlertOctagon },
  { slug: "trash", label: "Sampah", desc: "Hapus otomatis 30h", href: "/trash", icon: Trash2 },
  { slug: "contacts", label: "Kontak", desc: "Buku alamat & grup", href: "/contacts", icon: Users },
];

export function MailShell({ activeFolder, children }: MailShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-app text-primary">
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-4 border-b border-subtle bg-surface px-5">
        <Link href="/inbox" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm">
            <Mail className="h-4 w-4" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight">DKAMAIL</span>
            <span className="block text-[10px] leading-none text-secondary">
              Enterprise Mail Server
            </span>
          </div>
        </Link>

        <div className="hidden max-w-xl flex-1 items-center rounded-xl border border-subtle bg-elevated px-3.5 py-2 md:flex">
          <Search className="mr-2.5 h-4 w-4 text-secondary" />
          <input
            type="text"
            placeholder="Telusuri email, pengirim, atau subjek..."
            className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/inbox"
            title="Notifikasi"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-elevated text-secondary transition hover:bg-muted hover:text-primary"
          >
            <Bell className="h-4 w-4" />
          </Link>
          <ThemeToggle />
          <NavbarUserMenu mode="mail" />
        </div>
      </header>

      <div className="flex flex-1 w-full">
        <aside className="flex w-72 shrink-0 flex-col justify-between border-r border-subtle bg-surface p-4">
          <div className="space-y-6">
            <Link
              href="/compose"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground shadow-sm transition hover:opacity-90"
            >
              <PenSquare className="h-4 w-4" />
              Tulis Email Baru
            </Link>

            <div>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                Mailbox
              </p>
              <nav className="space-y-1">
                {MAILBOX_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeFolder === item.slug;
                  return (
                    <Link
                      key={item.slug}
                      href={item.href}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                        active
                          ? "bg-accent-soft text-accent"
                          : "text-primary hover:bg-elevated"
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
                Filter & Kontak
              </p>
              <nav className="space-y-1">
                {SECURITY_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeFolder === item.slug;
                  return (
                    <Link
                      key={item.slug}
                      href={item.href}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                        active
                          ? "bg-accent-soft text-accent"
                          : "text-primary hover:bg-elevated"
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
          </div>

          <div className="mt-6 rounded-xl border border-subtle bg-elevated p-3.5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-primary">
                <HardDrive className="h-3.5 w-3.5 text-secondary" />
                Kuota Mailbox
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
