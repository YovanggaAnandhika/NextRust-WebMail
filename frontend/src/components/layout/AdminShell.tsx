import { Globe, Activity, Shield, Users, Key, Server, Lock, FileClock } from "lucide-react";
import { AppShellFrame } from "@/components/layout/AppShellFrame";
import type { ShellNavGroup } from "@/components/layout/ShellSidebar";

interface AdminShellProps {
  activeMenu: "dashboard" | "domains" | "queue" | "mailboxes" | "access" | "certificates" | "audit-logs";
  children: React.ReactNode;
}

const ADMIN_GROUPS: ShellNavGroup[] = [
  {
    title: "Ringkasan & Infrastruktur",
    items: [
      {
        key: "dashboard",
        label: "Dashboard Server",
        desc: "Port SMTP/IMAP & metrik",
        href: "/admin/operations/dashboard",
        icon: <Server className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "domains",
        label: "Domain & DNS",
        desc: "MX, SPF, DKIM, DMARC",
        href: "/admin/mail/domains",
        icon: <Globe className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "queue",
        label: "Antrean SMTP",
        desc: "Log relay & status MX",
        href: "/admin/operations/queue",
        icon: <Activity className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "certificates",
        label: "Sertifikat TLS",
        desc: "SMTPS 465 & IMAPS 993",
        href: "/admin/mail/certificates",
        icon: <Lock className="h-4 w-4" strokeWidth={1.75} />,
      },
    ],
  },
  {
    title: "Akses & Audit",
    items: [
      {
        key: "mailboxes",
        label: "Mailbox & Kuota",
        desc: "Alamat email & alias",
        href: "/admin/mail/mailboxes",
        icon: <Users className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "access",
        label: "Peran & Izin",
        desc: "RBAC wildcard policy",
        href: "/admin/operations/access",
        icon: <Key className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "audit-logs",
        label: "Audit Log",
        desc: "Jejak aktivitas sistem",
        href: "/admin/operations/audit-logs",
        icon: <FileClock className="h-4 w-4" strokeWidth={1.75} />,
      },
    ],
  },
];

export function AdminShell({ activeMenu, children }: AdminShellProps) {
  return (
    <AppShellFrame
      mode="admin"
      brandTitle="DKAMAIL Admin"
      brandSubtitle="Mail Server Console"
      brandHref="/admin/mail/domains"
      brandIcon={<Shield className="h-4 w-4" strokeWidth={1.75} />}
      activeKey={activeMenu}
      groups={ADMIN_GROUPS}
    >
      {children}
    </AppShellFrame>
  );
}
