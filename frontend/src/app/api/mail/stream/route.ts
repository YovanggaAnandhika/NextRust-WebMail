import { NextResponse } from "next/server";
import { probeGrpcChannelReady } from "@/lib/grpc/client";

export async function GET() {
  const encoder = new TextEncoder();
  let closed = false;
  let pingTimer: ReturnType<typeof setInterval> | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  const cleanup = () => {
    closed = true;
    if (pingTimer) clearInterval(pingTimer);
    if (closeTimer) clearTimeout(closeTimer);
  };

  const stream = new ReadableStream({
    async start(controller) {
      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };

      const safeClose = () => {
        if (closed) return;
        cleanup();
        try {
          controller.close();
        } catch {
          // Controller sudah ditutup oleh runtime
        }
      };

      const ready = await probeGrpcChannelReady(2000);
      if (closed) return;

      safeEnqueue(
        `event: status\ndata: ${JSON.stringify({ grpcReady: ready, ts: Date.now() })}\n\n`,
      );

      pingTimer = setInterval(() => {
        safeEnqueue(`event: ping\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);
      }, 15_000);

      closeTimer = setTimeout(safeClose, 60_000);
    },
    cancel() {
      cleanup();
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
