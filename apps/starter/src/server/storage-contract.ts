import crypto from "node:crypto";

export type StorageDriverKind = "local" | "s3";

export type StoredObjectMeta = {
  key: string;
  driver: StorageDriverKind;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  sha256?: string;
};

/**
 * 通用文件存储源契约（支持本地磁盘与 S3/OSS/COS 对象存储并存）。
 */
export interface StorageAdapter {
  readonly driver: StorageDriverKind;
  put(input: {
    key: string;
    content: Uint8Array;
    mimeType: string;
    filename: string;
  }): Promise<StoredObjectMeta>;
  get(key: string): Promise<{ content: Uint8Array; meta: StoredObjectMeta } | null>;
  delete(key: string): Promise<void>;
}

/** 生成短时效下载签名令牌（避免将存储路径或永久直链暴露给客户端）。 */
export function signDownloadToken(
  objectKey: string,
  secret: string,
  options: { ttlSec?: number; nowMs?: number } = {},
): string {
  if (!secret || secret.length < 16) {
    throw new Error("Download signing secret must be at least 16 characters");
  }
  const exp = (options.nowMs ?? Date.now()) + (options.ttlSec ?? 300) * 1000;
  const payload = Buffer.from(JSON.stringify({ key: objectKey, exp }), "utf8").toString(
    "base64url",
  );
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyDownloadToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): { key: string; exp: number } | null {
  if (!secret || secret.length < 16) {
    throw new Error("Download signing secret must be at least 16 characters");
  }
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      key?: string;
      exp?: number;
    };
    if (!parsed.key || typeof parsed.exp !== "number" || parsed.exp < nowMs) {
      return null;
    }
    return { key: parsed.key, exp: parsed.exp };
  } catch {
    return null;
  }
}
