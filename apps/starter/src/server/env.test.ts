import assert from "node:assert/strict";
import test from "node:test";
import { parseServerEnv } from "./env.ts";

test("parseServerEnv applies safe defaults in development", () => {
  const env = parseServerEnv({ NODE_ENV: "development" });
  assert.equal(env.TZ, "Asia/Shanghai");
  assert.equal(env.STORAGE_DRIVER, "local");
  assert.equal(env.APP_COOKIE_SECURE, false);
});

test("parseServerEnv rejects missing or short secrets in production", () => {
  assert.throws(
    () => parseServerEnv({ NODE_ENV: "production", APP_SESSION_SECRET: "short" }),
    /APP_SESSION_SECRET/,
  );
  assert.throws(
    () =>
      parseServerEnv({
        NODE_ENV: "production",
        APP_SESSION_SECRET: "a".repeat(32),
        APP_CONFIG_ENCRYPTION_KEY: "tiny",
      }),
    /APP_CONFIG_ENCRYPTION_KEY/,
  );
  const ok = parseServerEnv({
    NODE_ENV: "production",
    APP_SESSION_SECRET: "a".repeat(32),
    APP_CONFIG_ENCRYPTION_KEY: "b".repeat(32),
    APP_COOKIE_SECURE: "true",
    STORAGE_DRIVER: "s3",
  });
  assert.equal(ok.APP_COOKIE_SECURE, true);
  assert.equal(ok.STORAGE_DRIVER, "s3");
});
