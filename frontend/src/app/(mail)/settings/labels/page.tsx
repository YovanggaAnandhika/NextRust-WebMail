import { MailShell } from "@/components/layout/MailShell";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { LabelManager } from "@/components/settings/LabelManager";
import { fetchActiveMailbox } from "@/lib/queries/mail";
import { fetchFolders } from "@/lib/queries/settings";

export default async function SettingsLabelsPage() {
  const mailbox = await fetchActiveMailbox();
  const folders = mailbox ? await fetchFolders(mailbox.id) : [];

  return (
    <MailShell activeFolder="settings">
      <div className="glass-panel min-h-full w-full rounded-none border-x-0 border-t-0 shadow-none">
        <SettingsTabs activeTab="labels" />
        <LabelManager mailboxId={mailbox?.id ?? ""} initialFolders={folders} />
      </div>
    </MailShell>
  );
}
