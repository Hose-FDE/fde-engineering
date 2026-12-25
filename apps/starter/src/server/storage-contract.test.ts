import assert from "node:assert/strict";
import test from "node:test";
import { signDownloadToken, verifyDownloadToken } from "./storage-contract.ts";

const SECRET = "storage-signing-secret-32-chars!!";

test("signDownloadToken issues short-lived verifiable download token", () => {
  const token = signDownloadToken("attachments/2026/inv.pdf", SECRET, {
    ttlSec: 60,
    nowMs: 1000,
  });
  assert.deepEqual(verifyDownloadToken(token, SECRET, 30_000), {
    key: "attachments/2026/inv.pdf",
    exp: 61_000,
  });
  assert.equal(verifyDownloadToken(token, SECRET, 62_000), null);
  assert.equal(verifyDownloadToken(token, "wrong-secret-32-characters-long!!", 30_000), null);
});
