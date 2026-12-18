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
  HardDrive,
  Users,
  Bell,
  Clock,
  Tag,
  Archive,
} from "lucide-react";
import { AppShellFrame } from "@/components/layout/AppShellFrame";
import type { ShellNavGroup } from "@/components/layout/ShellSidebar";
import { RealtimeInboxListener } from "@/components/mail/RealtimeInboxListener";
import { fetchActiveMailbox } from "@/lib/queries/mail";
import { fetchFolders } from "@/lib/queries/settings";

interface MailShellProps {
  activeFolder: string;
  children: React.ReactNode;
}

const MAIL_GROUPS: ShellNavGroup[] = [
  {
    title: "Mailbox",
    items: [
      {
        key: "inbox",
        label: "Kotak Masuk",
        desc: "Pesan masuk utama",
        href: "/mail/folders/inbox",
        icon: <Inbox className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "starred",
        label: "Berbintang",
        desc: "Ditandai penting",
        href: "/mail/folders/starred",
        icon: <Star className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "outbox",
        label: "Kotak Keluar",
        desc: "Antrean pengiriman",
        href: "/mail/folders/outbox",
        icon: <Clock className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "sent",
        label: "Terkirim",
        desc: "Riwayat email keluar",
        href: "/mail/folders/sent",
        icon: <Send className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "drafts",
        label: "Draf",
        desc: "Konsep tersimpan",
        href: "/mail/folders/drafts",
        icon: <FileText className="h-4 w-4" strokeWidth={1.75} />,
      },
    ],
  },
  {
    title: "Filter & Kontak",
    items: [
      {
        key: "all",
        label: "Semua Email",
        desc: "Semua pesan & arsip",
        href: "/mail/folders/all",
        icon: <Archive className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "spam",
        label: "Spam",
        desc: "Pesan mencurigakan",
        href: "/mail/folders/spam",
        icon: <AlertOctagon className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "trash",
        label: "Sampah",
        desc: "Hapus otomatis 30h",
        href: "/mail/folders/trash",
        icon: <Trash2 className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "contacts",
        label: "Kontak",
        desc: "Buku alamat & grup",
        href: "/mail/contacts",
        icon: <Users className="h-4 w-4" strokeWidth={1.75} />,
      },
    ],
  },
];

export async function MailShell({ activeFolder, children }: MailShellProps) {
  const mailbox = await fetchActiveMailbox();
  const folders = mailbox ? await fetchFolders(mailbox.id) : [];
  const customLabels = folders.filter((f) => !f.systemRole);

  const groups: ShellNavGroup[] =
    customLabels.length > 0
      ? [
          ...MAIL_GROUPS,
          {
            title: "Label",
            items: customLabels.map((lbl) => ({
              key: `label:${lbl.slug}`,
              label: lbl.name,
              desc: "Label kustom",
              href: `/mail/labels/${lbl.slug}`,
              icon: <Tag className="h-4 w-4" strokeWidth={1.75} />,
            })),
          },
        ]
      : MAIL_GROUPS;

  return (
    <AppShellFrame
      mode="mail"
      brandTitle="DKAMAIL"
      brandSubtitle="Webmail"
      brandHref="/mail/folders/inbox"
      brandIcon={<Mail className="h-4 w-4" strokeWidth={1.75} />}
      activeKey={activeFolder}
      groups={groups}
      navbarSearch
      navbarExtra={
        <Link
          href="/mail/folders/inbox"
          title="Notifikasi"
          aria-label="Notifikasi"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-elevated text-secondary hover:bg-muted hover:text-primary"
        >
          <Bell className="h-4 w-4" strokeWidth={1.75} />
        </Link>
      }
      cta={{
        label: "Tulis Email Baru",
        href: "/mail/compose",
        icon: <PenSquare className="h-4 w-4" strokeWidth={1.75} />,
      }}
      footer={
        <div className="mt-6 rounded-xl border border-subtle bg-elevated p-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-primary">
              <HardDrive className="h-3.5 w-3.5 text-secondary" strokeWidth={1.75} />
              Kuota Mailbox
            </span>
            <span className="text-secondary">0%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full w-1 rounded-full bg-accent" />
          </div>
          <p className="mt-1.5 text-[11px] text-secondary">0 MB dari 5 GB terpakai</p>
        </div>
      }
    >
      <RealtimeInboxListener />
      {children}
    </AppShellFrame>
  );
}
