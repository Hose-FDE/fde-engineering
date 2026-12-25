import crypto from "node:crypto";

function deriveKey(rawSecret: string): Buffer {
  if (!rawSecret || rawSecret.length < 16) {
    throw new Error("Encryption secret must be provided and at least 16 characters");
  }
  return crypto.createHash("sha256").update(rawSecret).digest();
}

/**
 * 使用 AES-256-GCM 加密敏感配置（如第三方 AppSecret / API Key）。
 * 密钥必须由调用方显式注入（来自环境变量），禁止在源码内硬编码默认密钥。
 */
export function encryptSecret(plainText: string, rawSecret: string): string {
  if (!plainText) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", deriveKey(rawSecret), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(payload: string, rawSecret: string): string {
  if (!payload) return "";
  const parts = payload.split(":");
  if (parts.length !== 3) return "";
  const [ivHex, tagHex, dataHex] = parts;
  if (!ivHex || !tagHex || !dataHex) return "";
  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      deriveKey(rawSecret),
      Buffer.from(ivHex, "hex"),
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return "";
  }
}

export function maskSecret(value: string): string {
  if (!value) return "";
  if (value.length <= 8) return "****";
  return `${value.slice(0, 4)}****${value.slice(-4)}`;
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function generateOpaqueToken(prefix = "fde"): {
  token: string;
  prefix: string;
  hash: string;
} {
  const token = `${prefix}_${crypto.randomBytes(24).toString("base64url")}`;
  return {
    token,
    prefix: token.slice(0, Math.min(12, token.length)),
    hash: sha256Hex(token),
  };
}
