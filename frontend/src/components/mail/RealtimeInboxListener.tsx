"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function RealtimeInboxListener() {
  const router = useRouter();

  useEffect(() => {
    const source = new EventSource("/api/mail/stream");
    source.addEventListener("mail", () => {
      router.refresh();
    });
    return () => {
      source.close();
    };
  }, [router]);

  return null;
}
