import Link from "next/link";
import { SlidersHorizontal, Tag, KeyRound, Server, Filter } from "lucide-react";

interface SettingsTabsProps {
  activeTab: "general" | "labels" | "filters" | "app-passwords" | "imap-pop";
}

const TABS = [
  {
    key: "general" as const,
    label: "Umum & Tanda Tangan",
    href: "/mail/settings/general",
    icon: SlidersHorizontal,
  },
  {
    key: "labels" as const,
    label: "Label & Folder",
    href: "/mail/settings/labels",
    icon: Tag,
  },
  {
    key: "filters" as const,
    label: "Filter Otomatis",
    href: "/mail/settings/filters",
    icon: Filter,
  },
  {
    key: "app-passwords" as const,
    label: "App Passwords",
    href: "/mail/settings/app-passwords",
    icon: KeyRound,
  },
  {
    key: "imap-pop" as const,
    label: "IMAP & SMTP",
    href: "/mail/settings/imap-pop",
    icon: Server,
  },
];

export function SettingsTabs({ activeTab }: SettingsTabsProps) {
  return (
    <nav className="flex flex-wrap items-center gap-1 border-b border-subtle px-4 pt-2">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.key;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "border-accent text-primary"
                : "border-transparent text-secondary hover:text-primary"
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.75} />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
