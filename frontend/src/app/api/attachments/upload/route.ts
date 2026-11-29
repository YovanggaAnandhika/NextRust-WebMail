import { NextRequest, NextResponse } from "next/server";
import * as grpc from "@grpc/grpc-js";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session";

interface GrpcAttachmentClient extends grpc.Client {
  InitUpload(
    req: {
      mailbox_id: string;
      filename: string;
      content_type: string;
      total_size_bytes: number;
      total_chunks: number;
    },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null, res?: { session_id: string }) => void,
  ): void;
  UploadChunk(
    req: {
      session_id: string;
      chunk_index: number;
      data: Buffer;
      sha256_checksum: string;
    },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: { chunk_uuid: string; completed: boolean },
    ) => void,
  ): void;
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get("file");
  const mailboxId = String(form.get("mailboxId") ?? "");

  if (!(file instanceof File) || !mailboxId) {
    return NextResponse.json({ error: "File dan mailboxId wajib diisi" }, { status: 400 });
  }

  const client = getDkamailServiceClient<GrpcAttachmentClient>(
    "attachments/attachments.proto",
    "attachments",
    "AttachmentService",
  );
  const md = createAuthMetadata(token);

  const chunkSize = 512 * 1024;
  const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));

  try {
    const sessionId = await new Promise<string>((resolve, reject) => {
      client.InitUpload(
        {
          mailbox_id: mailboxId,
          filename: file.name,
          content_type: file.type || "application/octet-stream",
          total_size_bytes: file.size,
          total_chunks: totalChunks,
        },
        md,
        (err, res) => {
          if (err || !res) reject(err ?? new Error("InitUpload gagal"));
          else resolve(res.session_id);
        },
      );
    });

    const buf = Buffer.from(await file.arrayBuffer());
    for (let i = 0; i < totalChunks; i++) {
      const slice = buf.subarray(i * chunkSize, (i + 1) * chunkSize);
      await new Promise<void>((resolve, reject) => {
        client.UploadChunk(
          { session_id: sessionId, chunk_index: i, data: slice, sha256_checksum: "" },
          md,
          (err) => {
            if (err) reject(err);
            else resolve();
          },
        );
      });
    }

    return NextResponse.json({ sessionId, filename: file.name, size: file.size });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload gagal";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
