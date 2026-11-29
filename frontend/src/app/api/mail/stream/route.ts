import { NextResponse } from "next/server";
import { probeGrpcChannelReady } from "@/lib/grpc/client";

export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const ready = await probeGrpcChannelReady(2000);
      controller.enqueue(
        encoder.encode(
          `event: status\ndata: ${JSON.stringify({ grpcReady: ready, ts: Date.now() })}\n\n`,
        ),
      );

      const timer = setInterval(() => {
        controller.enqueue(
          encoder.encode(`event: ping\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`),
        );
      }, 15_000);

      setTimeout(() => {
        clearInterval(timer);
        controller.close();
      }, 60_000);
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
