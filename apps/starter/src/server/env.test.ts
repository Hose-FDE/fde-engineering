import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { parseServerEnv } from "./env.ts";

test("parseServerEnv applies safe defaults in development", () => {
  const env = parseServerEnv({ NODE_ENV: "development" });
  assert.equal(env.TZ, "Asia/Shanghai");
  assert.equal(env.STORAGE_DRIVER, "local");
  assert.equal(env.APP_COOKIE_SECURE, false);
  assert.equal(env.APP_RUNTIME_MODE, "demo");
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
    PUBLIC_BASE_URL: "https://app.example.com",
    STORAGE_DRIVER: "s3",
  });
  assert.equal(ok.APP_COOKIE_SECURE, true);
  assert.equal(ok.STORAGE_DRIVER, "s3");
  assert.equal(ok.APP_RUNTIME_MODE, "production");
});

test("production runtime rejects insecure cookies and non-HTTPS public URLs", () => {
  const base = {
    NODE_ENV: "production" as const,
    APP_SESSION_SECRET: "a".repeat(32),
    APP_CONFIG_ENCRYPTION_KEY: "b".repeat(32),
  };
  assert.throws(
    () => parseServerEnv({ ...base, PUBLIC_BASE_URL: "https://app.example.com" }),
    /APP_COOKIE_SECURE/,
  );
  assert.throws(
    () =>
      parseServerEnv({
        ...base,
        APP_COOKIE_SECURE: "true",
        PUBLIC_BASE_URL: "http://app.example.com",
      }),
    /HTTPS URL/,
  );
  assert.throws(
    () =>
      parseServerEnv({
        ...base,
        APP_COOKIE_SECURE: "true",
        PUBLIC_BASE_URL: "https://app.example.com",
        APP_CONFIG_ENCRYPTION_KEY: "a".repeat(32),
      }),
    /must be different/,
  );
});

test("demo runtime can use local HTTP and does not require production secrets", () => {
  const env = parseServerEnv({ NODE_ENV: "production", APP_RUNTIME_MODE: "demo" });
  assert.equal(env.APP_RUNTIME_MODE, "demo");
});

test("production runtime rejects known placeholder secrets", () => {
  assert.throws(
    () =>
      parseServerEnv({
        NODE_ENV: "production",
        APP_SESSION_SECRET: "local-compose-session-secret-change-me-32",
        APP_CONFIG_ENCRYPTION_KEY: "b".repeat(32),
        APP_COOKIE_SECURE: "true",
        PUBLIC_BASE_URL: "https://app.example.com",
      }),
    /placeholder values/,
  );
});

test("container preflight rejects invalid production configuration before launch", () => {
  const result = spawnSync(process.execPath, ["deploy/validate-production-env.mjs"], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      ...process.env,
      APP_RUNTIME_MODE: "production",
      APP_SESSION_SECRET: "a".repeat(32),
      APP_CONFIG_ENCRYPTION_KEY: "b".repeat(32),
      APP_COOKIE_SECURE: "false",
      PUBLIC_BASE_URL: "http://app.example.com",
    },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /APP_COOKIE_SECURE must be true/);
});
