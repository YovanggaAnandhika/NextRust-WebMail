import { MailShell } from "@/components/layout/MailShell";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { AppPasswordGenerator } from "@/components/settings/AppPasswordGenerator";
import { fetchActiveMailbox } from "@/lib/queries/mail";
import { fetchAppPasswords } from "@/lib/queries/settings";
import { deleteAppPasswordAction } from "@/lib/actions/settings";
import { KeyRound, Trash2 } from "lucide-react";

export default async function AppPasswordsPage() {
  const mailbox = await fetchActiveMailbox();
  const appPasswords = mailbox ? await fetchAppPasswords(mailbox.id) : [];

  return (
    <MailShell activeFolder="settings">
      <div className="glass-panel min-h-full w-full rounded-none border-x-0 border-t-0 shadow-none">
        <SettingsTabs activeTab="app-passwords" />
        <div className="divide-y divide-subtle">
          <AppPasswordGenerator mailboxId={mailbox?.id ?? ""} />

          <div className="divide-y divide-subtle">
            {appPasswords.length === 0 ? (
              <p className="px-6 py-5 text-sm text-secondary">Belum ada App Password aktif.</p>
            ) : (
              appPasswords.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 px-6 py-4">
                  <div className="flex items-center gap-2.5">
                    <KeyRound className="h-4 w-4 text-secondary" strokeWidth={1.75} />
                    <div>
                      <p className="text-sm font-medium text-primary">{item.label}</p>
                      <p className="text-xs text-secondary">
                        Dibuat {new Date(item.createdAt).toLocaleDateString("id-ID")}
                      </p>
                    </div>
                  </div>
                  <form
                    action={async () => {
                      "use server";
                      if (mailbox?.id) await deleteAppPasswordAction(mailbox.id, item.id);
                    }}
                  >
                    <button
                      type="submit"
                      title="Cabut App Password"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </form>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </MailShell>
  );
}
