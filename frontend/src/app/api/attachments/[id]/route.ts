import { NextRequest, NextResponse } from "next/server";
import * as grpc from "@grpc/grpc-js";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session";

interface GrpcDownloadClient extends grpc.Client {
  DownloadAttachment(
    req: { attachment_id: string },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: { filename: string; content_type: string; data: Buffer },
    ) => void,
  ): void;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const client = getDkamailServiceClient<GrpcDownloadClient>(
    "attachments/attachments.proto",
    "attachments",
    "AttachmentService",
  );
  const md = createAuthMetadata(token);

  try {
    const file = await new Promise<{ filename: string; content_type: string; data: Buffer }>(
      (resolve, reject) => {
        client.DownloadAttachment({ attachment_id: id }, md, (err, res) => {
          if (err || !res) reject(err ?? new Error("Not found"));
          else resolve(res);
        });
      },
    );

    return new NextResponse(new Uint8Array(file.data), {
      headers: {
        "Content-Type": file.content_type || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${file.filename}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Lampiran tidak ditemukan" }, { status: 404 });
  }
}
