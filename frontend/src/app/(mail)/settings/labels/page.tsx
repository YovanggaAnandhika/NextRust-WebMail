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
      <div className="w-full">
        <SettingsTabs activeTab="labels" />
        <div className="p-4 sm:p-6">
          <LabelManager mailboxId={mailbox?.id ?? ""} initialFolders={folders} />
        </div>
      </div>
    </MailShell>
  );
}
