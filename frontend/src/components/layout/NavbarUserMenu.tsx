"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ChevronDown,
  KeyRound,
  LogOut,
  Settings,
  Shield,
  Mail,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";

interface NavbarUserMenuProps {
  mode: "mail" | "admin";
  displayName?: string;
  email?: string;
}

export function NavbarUserMenu({
  mode,
  displayName = "Super Admin",
  email = "superadmin@dkaapis.com",
}: NavbarUserMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const initials = displayName
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2.5 rounded-full border border-subtle bg-elevated py-1 pl-1.5 pr-3 transition hover:bg-muted"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
          {initials || "DK"}
        </div>
        <div className="hidden text-left sm:block">
          <div className="text-xs font-semibold leading-tight text-primary">
            {displayName}
          </div>
          <div className="text-[10px] leading-tight text-secondary">{email}</div>
        </div>
        <ChevronDown className="h-3.5 w-3.5 text-secondary" />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-subtle bg-surface shadow-lg">
          <div className="border-b border-subtle bg-elevated px-4 py-3">
            <p className="text-sm font-semibold text-primary">{displayName}</p>
            <p className="truncate text-xs text-secondary">{email}</p>
          </div>

          <div className="p-1.5">
            <Link
              href="/settings/app-passwords"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-primary transition hover:bg-elevated"
            >
              <KeyRound className="h-4 w-4 text-secondary" />
              <div>
                <div className="font-medium">App Passwords</div>
                <div className="text-[11px] text-secondary">Koneksi SMTP & IMAP</div>
              </div>
            </Link>

            <Link
              href="/settings/app-passwords"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-primary transition hover:bg-elevated"
            >
              <Settings className="h-4 w-4 text-secondary" />
              <div>
                <div className="font-medium">Pengaturan Akun</div>
                <div className="text-[11px] text-secondary">Tanda tangan & keamanan</div>
              </div>
            </Link>

            {mode === "mail" ? (
              <Link
                href="/apps/domains"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-primary transition hover:bg-elevated"
              >
                <Shield className="h-4 w-4 text-accent" />
                <div>
                  <div className="font-medium">Admin Console</div>
                  <div className="text-[11px] text-secondary">Domain, DNS & Queue</div>
                </div>
              </Link>
            ) : (
              <Link
                href="/inbox"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-primary transition hover:bg-elevated"
              >
                <Mail className="h-4 w-4 text-accent" />
                <div>
                  <div className="font-medium">Buka Webmail</div>
                  <div className="text-[11px] text-secondary">Kembali ke kotak masuk</div>
                </div>
              </Link>
            )}
          </div>

          <div className="border-t border-subtle p-1.5">
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-danger transition hover:bg-danger-soft"
              >
                <LogOut className="h-4 w-4" />
                Keluar dari Sesi
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
