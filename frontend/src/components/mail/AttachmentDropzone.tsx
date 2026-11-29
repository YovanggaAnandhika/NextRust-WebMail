"use client";

import { useState } from "react";
import { Paperclip, X, CheckCircle2 } from "lucide-react";

interface UploadedAttachment {
  sessionId: string;
  filename: string;
  size: number;
}

interface AttachmentDropzoneProps {
  mailboxId: string;
}

export function AttachmentDropzone({ mailboxId }: AttachmentDropzoneProps) {
  const [files, setFiles] = useState<UploadedAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !mailboxId) return;
    setUploading(true);
    setError(null);

    for (const file of Array.from(fileList)) {
      const form = new FormData();
      form.append("file", file);
      form.append("mailboxId", mailboxId);

      const res = await fetch("/api/attachments/upload", { method: "POST", body: form });
      const data = (await res.json()) as {
        sessionId?: string;
        filename?: string;
        size?: number;
        error?: string;
      };

      if (!res.ok || !data.sessionId) {
        setError(data.error ?? "Gagal mengunggah lampiran");
      } else {
        setFiles((prev) => [
          ...prev,
          { sessionId: data.sessionId!, filename: data.filename!, size: data.size ?? 0 },
        ]);
      }
    }
    setUploading(false);
  };

  return (
    <div className="space-y-2">
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-subtle bg-elevated/60 px-4 py-3 text-xs font-medium text-secondary hover:border-accent hover:text-primary">
        <Paperclip className="h-4 w-4" strokeWidth={1.75} />
        <span>
          {uploading
            ? "Mengenkripsi & mengunggah lampiran..."
            : "Lampirkan file (enkripsi AES-256-GCM per chunk)"}
        </span>
        <input
          type="file"
          multiple
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
      </label>

      {error && <p className="text-xs text-danger">{error}</p>}

      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((f) => (
            <span
              key={f.sessionId}
              className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-3 py-1 text-xs text-primary"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              <span>{f.filename}</span>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((x) => x.sessionId !== f.sessionId))}
                aria-label="Hapus lampiran"
                className="text-secondary hover:text-danger"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
