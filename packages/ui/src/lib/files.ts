export type AttachmentStatus = "pending" | "uploading" | "uploaded" | "error";

export type AttachmentRecord = {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType?: string;
  url?: string;
  status: AttachmentStatus;
  progress?: number;
  error?: string;
};

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function isPreviewableImage(name: string, mimeType?: string): boolean {
  if (mimeType?.startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(name);
}

export function isPreviewablePdf(name: string, mimeType?: string): boolean {
  if (mimeType === "application/pdf") return true;
  return /\.pdf$/i.test(name);
}

/** 校验上传文件是否符合大小与扩展名/MIME 白名单要求。 */
export function validateUploadFile(
  file: { name: string; size: number; type?: string },
  options: {
    maxBytes?: number;
    acceptExtensions?: readonly string[];
  } = {},
): { ok: true } | { ok: false; error: string } {
  const maxBytes = options.maxBytes ?? 20 * 1024 * 1024;
  if (file.size <= 0) {
    return { ok: false, error: `「${file.name}」为空文件，无法上传` };
  }
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `「${file.name}」超出大小限制（最大 ${formatFileSize(maxBytes)}）`,
    };
  }
  if (options.acceptExtensions && options.acceptExtensions.length > 0) {
    const ext = file.name.includes(".") ? `.${file.name.split(".").pop()!.toLowerCase()}` : "";
    const allowed = options.acceptExtensions.map((item) => item.toLowerCase());
    if (!ext || !allowed.includes(ext)) {
      return {
        ok: false,
        error: `「${file.name}」格式不支持，仅允许：${allowed.join(" / ")}`,
      };
    }
  }
  return { ok: true };
}
