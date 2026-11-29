import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "dkamail_session";

export async function getSessionToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value;
}

export function hasPermission(granted: string[], required: string): boolean {
  return granted.some((pattern) => {
    if (pattern === "*" || pattern === required) return true;
    if (pattern.endsWith(".*")) {
      const prefix = pattern.slice(0, -2);
      return required === prefix || required.startsWith(`${prefix}.`);
    }
    return false;
  });
}
