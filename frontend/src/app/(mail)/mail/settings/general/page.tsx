import { MailShell } from "@/components/layout/MailShell";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { SignatureManager } from "@/components/settings/SignatureManager";
import { fetchActiveMailbox } from "@/lib/queries/mail";
import { fetchSignatures } from "@/lib/queries/settings";

export default async function SettingsGeneralPage() {
  const mailbox = await fetchActiveMailbox();
  const signatures = mailbox ? await fetchSignatures(mailbox.id) : [];

  return (
    <MailShell activeFolder="settings">
      <div className="glass-panel min-h-full w-full rounded-none border-x-0 border-t-0 shadow-none">
        <SettingsTabs activeTab="general" />
        <div className="divide-y divide-subtle">
          <div className="flex flex-col gap-1 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-sm font-semibold text-primary">Identitas Mailbox Aktif</h1>
              <p className="text-xs text-secondary">Alamat pengirim utama untuk webmail &amp; SMTP</p>
            </div>
            <span className="font-mono text-sm font-medium text-primary">
              {mailbox?.email ?? "Belum ada mailbox"}
            </span>
          </div>
          <SignatureManager mailboxId={mailbox?.id ?? ""} initialItems={signatures} />
        </div>
      </div>
    </MailShell>
  );
}
