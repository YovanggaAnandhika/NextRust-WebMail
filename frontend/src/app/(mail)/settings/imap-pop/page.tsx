import { MailShell } from "@/components/layout/MailShell";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { Server, KeyRound } from "lucide-react";

export default function SettingsImapPopPage() {
  return (
    <MailShell activeFolder="settings">
      <div className="w-full">
        <SettingsTabs activeTab="imap-pop" />
        <div className="grid w-full grid-cols-1 gap-4 p-4 sm:p-6 md:grid-cols-2">
          <div className="glass-panel rounded-2xl p-5">
            <div className="mb-3 flex items-center gap-2 font-semibold text-primary">
              <Server className="h-4 w-4 text-accent" strokeWidth={1.75} />
              SMTP Outgoing (Kirim Email)
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-secondary">Server</dt>
                <dd className="font-mono text-primary">mail.dkaapis.com</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-secondary">Port STARTTLS</dt>
                <dd className="font-mono text-primary">587</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-secondary">Port SMTPS (SSL)</dt>
                <dd className="font-mono text-primary">465</dd>
              </div>
            </dl>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <div className="mb-3 flex items-center gap-2 font-semibold text-primary">
              <KeyRound className="h-4 w-4 text-success" strokeWidth={1.75} />
              IMAP Incoming (Sinkronisasi)
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-secondary">Server</dt>
                <dd className="font-mono text-primary">mail.dkaapis.com</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-secondary">Port IMAPS (SSL)</dt>
                <dd className="font-mono text-primary">993</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-secondary">Port STARTTLS</dt>
                <dd className="font-mono text-primary">143</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </MailShell>
  );
}
