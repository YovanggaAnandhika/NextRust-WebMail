"use server";

import * as grpc from "@grpc/grpc-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { getDkamailServiceClient } from "@/lib/grpc/services";

interface GrpcAuthClient extends grpc.Client {
  Login(
    req: { email: string; password: string },
    cb: (err: grpc.ServiceError | null, res?: { access_token: string }) => void,
  ): void;
}

export async function loginAction(formData: FormData): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email dan password wajib diisi" };
  }

  try {
    const client = getDkamailServiceClient<GrpcAuthClient>(
      "auth/auth.proto",
      "auth",
      "AuthService",
    );

    const token = await new Promise<string>((resolve, reject) => {
      client.Login({ email, password }, (err, res) => {
        if (err || !res) {
          reject(err ?? new Error("Login gagal"));
          return;
        }
        resolve(res.access_token);
      });
    });

    const store = await cookies();
    store.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 3600,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal login";
    return { error: message };
  }

  redirect("/mail/folders/inbox");
}

export async function logoutAction(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
  redirect("/login");
}
