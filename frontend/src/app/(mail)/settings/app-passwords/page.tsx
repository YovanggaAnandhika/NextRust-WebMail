import { MailShell } from "@/components/layout/MailShell";
import { Server, KeyRound } from "lucide-react";

export default function AppPasswordsPage() {
  return (
    <MailShell activeFolder="settings">
      <div className="w-full space-y-6">
        <div>
          <h1 className="text-2xl font-bold">App Passwords & Klien Pihak Ketiga</h1>
          <p className="text-sm text-slate-500">
            Gunakan konfigurasi di bawah ini untuk menghubungkan Thunderbird, Apple Mail, Outlook, atau aplikasi SMTP/IMAP lainnya.
          </p>
        </div>

        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center gap-2 font-semibold">
              <Server className="h-4 w-4 text-blue-600" />
              SMTP Outgoing (Kirim Email)
            </div>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Server</dt>
                <dd className="font-mono">mail.domain-anda.com</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Port STARTTLS</dt>
                <dd className="font-mono">587</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Port SMTPS (SSL)</dt>
                <dd className="font-mono">465</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center gap-2 font-semibold">
              <KeyRound className="h-4 w-4 text-emerald-600" />
              IMAP Incoming (Sinkronisasi)
            </div>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Server</dt>
                <dd className="font-mono">mail.domain-anda.com</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Port IMAPS (SSL)</dt>
                <dd className="font-mono">993</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Port STARTTLS</dt>
                <dd className="font-mono">143</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </MailShell>
  );
}
