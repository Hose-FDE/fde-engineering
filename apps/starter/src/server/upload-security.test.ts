import assert from "node:assert/strict";
import test from "node:test";
import {
  assertAllowedExternalUrl,
  assertResolvedPublicHost,
  assertSafeArchiveEntry,
  isPublicIpAddress,
} from "./upload-security.ts";

test("isPublicIpAddress blocks private, loopback, and link-local addresses", () => {
  assert.equal(isPublicIpAddress("127.0.0.1"), false);
  assert.equal(isPublicIpAddress("10.0.0.5"), false);
  assert.equal(isPublicIpAddress("169.254.169.254"), false);
  assert.equal(isPublicIpAddress("192.168.1.10"), false);
  assert.equal(isPublicIpAddress("::1"), false);
  assert.equal(isPublicIpAddress("fe80::1"), false);
  assert.equal(isPublicIpAddress("8.8.8.8"), true);
});

test("assertAllowedExternalUrl enforces HTTPS and domain allowlist", () => {
  const url = assertAllowedExternalUrl("https://open.feishu.cn/api/v1/file", ["feishu.cn"]);
  assert.equal(url.hostname, "open.feishu.cn");
  assert.throws(() => assertAllowedExternalUrl("http://open.feishu.cn/file", ["feishu.cn"]));
  assert.throws(() => assertAllowedExternalUrl("https://evil.example.com/file", ["feishu.cn"]));
  assert.throws(() => assertAllowedExternalUrl("https://127.0.0.1/secret", ["127.0.0.1"]));
});

test("assertResolvedPublicHost rejects any non-public or empty DNS result", async () => {
  const publicRecords = await assertResolvedPublicHost("open.feishu.cn", async () => [
    { address: "8.8.8.8", family: 4 },
  ]);
  assert.equal(publicRecords.length, 1);

  await assert.rejects(() => assertResolvedPublicHost("empty.example.com", async () => []));
  await assert.rejects(() =>
    assertResolvedPublicHost("rebind.example.com", async () => [
      { address: "8.8.8.8", family: 4 },
      { address: "10.0.0.8", family: 4 },
    ]),
  );
});

test("assertSafeArchiveEntry blocks zip-slip and bomb thresholds", () => {
  assert.doesNotThrow(() =>
    assertSafeArchiveEntry("invoices/2026/a.pdf", {
      entryIndex: 0,
      entryBytes: 1024,
      totalBytesSoFar: 0,
    }),
  );
  assert.throws(() =>
    assertSafeArchiveEntry("../../etc/passwd", {
      entryIndex: 0,
      entryBytes: 12,
      totalBytesSoFar: 0,
    }),
  );
  assert.throws(() =>
    assertSafeArchiveEntry("a.bin", {
      entryIndex: 100,
      entryBytes: 10,
      totalBytesSoFar: 0,
    }),
  );
  assert.throws(() =>
    assertSafeArchiveEntry(
      "huge.bin",
      { entryIndex: 0, entryBytes: 500, totalBytesSoFar: 600 },
      { maxArchiveTotalBytes: 1000 },
    ),
  );
});
