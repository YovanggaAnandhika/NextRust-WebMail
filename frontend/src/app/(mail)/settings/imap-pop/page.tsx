import { MailShell } from "@/components/layout/MailShell";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { Server, KeyRound } from "lucide-react";

export default function SettingsImapPopPage() {
  return (
    <MailShell activeFolder="settings">
      <div className="glass-panel min-h-full w-full rounded-none border-x-0 border-t-0 shadow-none">
        <SettingsTabs activeTab="imap-pop" />
        <div className="divide-y divide-subtle">
          <div className="px-6 py-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
              <Server className="h-4 w-4 text-accent" strokeWidth={1.75} />
              SMTP Outgoing (Kirim Email)
            </div>
            <dl className="max-w-md space-y-2 text-sm">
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

          <div className="px-6 py-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
              <KeyRound className="h-4 w-4 text-success" strokeWidth={1.75} />
              IMAP Incoming (Sinkronisasi)
            </div>
            <dl className="max-w-md space-y-2 text-sm">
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
