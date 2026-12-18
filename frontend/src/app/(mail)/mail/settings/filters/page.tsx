import { MailShell } from "@/components/layout/MailShell";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { FilterManager } from "@/components/settings/FilterManager";
import { fetchActiveMailbox } from "@/lib/queries/mail";
import { fetchFilterRules } from "@/lib/queries/settings";

export default async function SettingsFiltersPage() {
  const mailbox = await fetchActiveMailbox();
  const rules = mailbox ? await fetchFilterRules(mailbox.id) : [];

  return (
    <MailShell activeFolder="settings">
      <div className="glass-panel min-h-full w-full rounded-none border-x-0 border-t-0 shadow-none">
        <SettingsTabs activeTab="filters" />
        <FilterManager mailboxId={mailbox?.id ?? ""} initialRules={rules} />
      </div>
    </MailShell>
  );
}
