import assert from "node:assert/strict";
import test from "node:test";
import { generateOpaqueToken } from "./crypto.ts";
import {
  createSessionToken,
  extractApiKeyHeader,
  hashPassword,
  matchApiKeyRecord,
  verifyPassword,
  verifySessionToken,
} from "./auth-contract.ts";

const SECRET = "session-signing-secret-at-least-32!";

test("hashPassword and verifyPassword use scrypt with timingSafeEqual", () => {
  const hash = hashPassword("StrongPass#2026");
  assert.equal(verifyPassword("StrongPass#2026", hash), true);
  assert.equal(verifyPassword("WrongPass#2026", hash), false);
});

test("session token round-trip and expiration enforcement", () => {
  const token = createSessionToken(
    { uid: "u-1", name: "林知远", permissions: ["reviews:read"] },
    SECRET,
    { ttlMs: 5000, nowMs: 1000 },
  );
  const valid = verifySessionToken(token, SECRET, 3000);
  assert.equal(valid?.uid, "u-1");
  assert.equal(verifySessionToken(token, SECRET, 7000), null);
  assert.equal(verifySessionToken(`${token}x`, SECRET, 3000), null);
});

test("extractApiKeyHeader supports x-api-key and Bearer tokens", () => {
  assert.equal(extractApiKeyHeader(new Headers({ "x-api-key": "fde_123" })), "fde_123");
  assert.equal(extractApiKeyHeader(new Headers({ authorization: "Bearer fde_456" })), "fde_456");
  assert.equal(extractApiKeyHeader(new Headers()), null);
});

test("matchApiKeyRecord verifies active non-expired hashed keys", () => {
  const key = generateOpaqueToken("sys");
  const records = [
    {
      id: "k1",
      keyHash: key.hash,
      ownerId: "system",
      scope: "read" as const,
      enabled: true,
      revoked: false,
      expiresAt: "2026-12-31T23:59:59Z",
    },
  ];
  assert.equal(matchApiKeyRecord(key.token, records, "2026-12-20T00:00:00Z")?.id, "k1");
  assert.equal(matchApiKeyRecord(key.token, records, "2027-01-01T00:00:00Z"), null);
  assert.equal(
    matchApiKeyRecord(key.token, [{ ...records[0]!, revoked: true }], "2026-12-20T00:00:00Z"),
    null,
  );
});
