import { MailShell } from "@/components/layout/MailShell";
import { Server, KeyRound } from "lucide-react";

export default function AppPasswordsPage() {
  return (
    <MailShell activeFolder="settings">
      <div className="w-full space-y-5">
        <div className="rounded-xl border border-subtle bg-surface px-5 py-4 shadow-sm">
          <h1 className="text-xl font-bold text-primary">App Passwords & Klien Pihak Ketiga</h1>
          <p className="text-xs text-secondary">
            Gunakan konfigurasi di bawah ini untuk menghubungkan Thunderbird, Apple Mail, Outlook, atau aplikasi SMTP/IMAP lainnya.
          </p>
        </div>

        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-subtle bg-surface p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2 font-semibold text-primary">
              <Server className="h-4 w-4 text-accent" />
              SMTP Outgoing (Kirim Email)
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-secondary">Server</dt>
                <dd className="font-mono text-primary">mail.domain-anda.com</dd>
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

          <div className="rounded-xl border border-subtle bg-surface p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2 font-semibold text-primary">
              <KeyRound className="h-4 w-4 text-success" />
              IMAP Incoming (Sinkronisasi)
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-secondary">Server</dt>
                <dd className="font-mono text-primary">mail.domain-anda.com</dd>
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
