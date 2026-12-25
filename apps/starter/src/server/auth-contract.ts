import crypto from "node:crypto";
import { sha256Hex } from "./crypto.ts";

export type SessionPayload = {
  uid: string;
  name?: string;
  permissions?: readonly string[];
  exp: number;
};

export type StoredApiKeyRecord = {
  id: string;
  keyHash: string;
  ownerId: string;
  scope: "read" | "read_write";
  enabled: boolean;
  revoked: boolean;
  expiresAt?: string;
};

const DEFAULT_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashPassword(password: string): string {
  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function assertSigningSecret(secret: string): void {
  if (!secret || secret.length < 16) {
    throw new Error("Signing secret must be provided and at least 16 characters");
  }
}

export function createSessionToken(
  user: Omit<SessionPayload, "exp">,
  secret: string,
  options: { ttlMs?: number; nowMs?: number } = {},
): string {
  assertSigningSecret(secret);
  const exp = (options.nowMs ?? Date.now()) + (options.ttlMs ?? DEFAULT_SESSION_TTL_MS);
  const payload = Buffer.from(JSON.stringify({ ...user, exp }), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): SessionPayload | null {
  assertSigningSecret(secret);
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
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;
    if (!parsed.uid || typeof parsed.exp !== "number" || parsed.exp < nowMs) {
      return null;
    }
    return {
      uid: parsed.uid,
      name: parsed.name,
      permissions: parsed.permissions,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function extractApiKeyHeader(headers: Headers): string | null {
  const direct = headers.get("x-api-key")?.trim();
  if (direct) return direct;
  const auth = headers.get("authorization")?.trim();
  if (auth && /^bearer\s+/i.test(auth)) {
    return auth.replace(/^bearer\s+/i, "").trim() || null;
  }
  return null;
}

/** 根据请求携带的明文 Key 哈希比对已存储密钥记录（校验启用、吊销与过期时间）。 */
export function matchApiKeyRecord(
  presentedKey: string,
  records: readonly StoredApiKeyRecord[],
  nowIso = new Date().toISOString(),
): StoredApiKeyRecord | null {
  if (!presentedKey) return null;
  const presentedHash = Buffer.from(sha256Hex(presentedKey), "hex");
  for (const record of records) {
    if (!record.enabled || record.revoked) continue;
    if (record.expiresAt && record.expiresAt <= nowIso) continue;
    const candidateHash = Buffer.from(record.keyHash, "hex");
    if (
      candidateHash.length === presentedHash.length &&
      crypto.timingSafeEqual(candidateHash, presentedHash)
    ) {
      return record;
    }
  }
  return null;
}
