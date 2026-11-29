"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { loginAction } from "@/lib/actions/auth";
import { ThemeToggle } from "@/contexts/ThemeProvider";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    const res = await loginAction(formData);
    if (res?.error) {
      setError(res.error);
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-app p-4 text-primary">
      <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Masuk ke DKAMAIL</h1>
              <p className="text-xs text-secondary">Webmail & Mail Server Console</p>
            </div>
          </div>
          <ThemeToggle />
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}
          </div>
        )}

        <form action={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-primary">Email</label>
            <input
              name="email"
              type="email"
              required
              placeholder="superadmin@dkaapis.com"
              className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-primary">Password</label>
            <input
              name="password"
              type="password"
              required
              placeholder="••••••••"
              className="w-full rounded-lg border border-subtle bg-app px-3 py-2 text-sm text-primary outline-none focus:border-accent"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Memverifikasi..." : "Masuk"}
          </button>
        </form>
      </div>
    </main>
  );
}
