import { Globe, Activity, Shield, Users, Key } from "lucide-react";
import { AppShellFrame, ShellNavGroup } from "@/components/layout/AppShellFrame";

interface AdminShellProps {
  activeMenu: "domains" | "queue" | "mailboxes" | "access";
  children: React.ReactNode;
}

const ADMIN_GROUPS: ShellNavGroup[] = [
  {
    title: "Infrastruktur Mail",
    items: [
      {
        key: "domains",
        label: "Domain & DNS",
        desc: "Cloudflare MX, SPF, DKIM",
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
    ],
  },
  {
    title: "Akses & Identitas",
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
