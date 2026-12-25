import assert from "node:assert/strict";
import test from "node:test";
import { decryptSecret, encryptSecret, generateOpaqueToken, maskSecret } from "./crypto.ts";

const KEY = "unit-test-encryption-key-32-chars!";
const WRONG_KEY = "another-encryption-key-32-chars!!!";

test("encryptSecret and decryptSecret round-trip with AES-256-GCM", () => {
  const cipher = encryptSecret("sk_live_secret_value", KEY);
  assert.notEqual(cipher, "sk_live_secret_value");
  assert.equal(cipher.split(":").length, 3);
  assert.equal(decryptSecret(cipher, KEY), "sk_live_secret_value");
  assert.equal(decryptSecret(cipher, WRONG_KEY), "");
});

test("encryptSecret rejects missing or short secret key", () => {
  assert.throws(() => encryptSecret("value", "short"), /at least 16/);
});

test("maskSecret redacts middle characters and short secrets", () => {
  assert.equal(maskSecret(""), "");
  assert.equal(maskSecret("123456"), "****");
  assert.equal(maskSecret("sk_live_12345678"), "sk_l****5678");
});

test("generateOpaqueToken returns token, short prefix, and sha256 hash", () => {
  const generated = generateOpaqueToken("sys");
  assert.equal(generated.token.startsWith("sys_"), true);
  assert.equal(generated.prefix, generated.token.slice(0, 12));
  assert.equal(generated.hash.length, 64);
});
