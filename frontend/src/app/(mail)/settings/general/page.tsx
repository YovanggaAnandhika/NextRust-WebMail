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
      <div className="w-full">
        <SettingsTabs activeTab="general" />
        <div className="space-y-4 p-4 sm:p-6">
          <div className="glass-panel rounded-2xl p-5">
            <h1 className="text-base font-semibold text-primary">Identitas Mailbox Aktif</h1>
            <p className="mt-1 text-sm text-secondary">
              Alamat email utama:{" "}
              <span className="font-mono font-medium text-primary">
                {mailbox?.email ?? "Belum ada mailbox"}
              </span>
            </p>
          </div>
          <SignatureManager mailboxId={mailbox?.id ?? ""} initialItems={signatures} />
        </div>
      </div>
    </MailShell>
  );
}
