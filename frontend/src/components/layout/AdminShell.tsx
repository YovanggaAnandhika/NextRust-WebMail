import { Globe, Activity, Shield, Users, Key, Server, Lock, FileClock } from "lucide-react";
import { AppShellFrame, ShellNavGroup } from "@/components/layout/AppShellFrame";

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
        href: "/apps/dashboard",
        icon: <Server className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "domains",
        label: "Domain & DNS",
        desc: "MX, SPF, DKIM, DMARC",
        href: "/apps/domains",
        icon: <Globe className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "queue",
        label: "Antrean SMTP",
        desc: "Log relay & status MX",
        href: "/apps/queue",
        icon: <Activity className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "certificates",
        label: "Sertifikat TLS",
        desc: "SMTPS 465 & IMAPS 993",
        href: "/apps/certificates",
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
        href: "/apps/mailboxes",
        icon: <Users className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "access",
        label: "Peran & Izin",
        desc: "RBAC wildcard policy",
        href: "/apps/access",
        icon: <Key className="h-4 w-4" strokeWidth={1.75} />,
      },
      {
        key: "audit-logs",
        label: "Audit Log",
        desc: "Jejak aktivitas sistem",
        href: "/apps/audit-logs",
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
      brandHref="/apps/domains"
      brandIcon={<Shield className="h-4 w-4" strokeWidth={1.75} />}
      activeKey={activeMenu}
      groups={ADMIN_GROUPS}
    >
      {children}
    </AppShellFrame>
  );
}
