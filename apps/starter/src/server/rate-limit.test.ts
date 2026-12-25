import assert from "node:assert/strict";
import test from "node:test";
import { createRateLimiter } from "./rate-limit.ts";

test("createRateLimiter allows within window, blocks excess, and resets after expiry", () => {
  let clock = 1000;
  const limiter = createRateLimiter({ limit: 2, windowMs: 10_000, now: () => clock });

  const first = limiter.check("ip:1");
  assert.equal(first.allowed, true);
  assert.equal(first.remaining, 1);

  clock += 1000;
  const second = limiter.check("ip:1");
  assert.equal(second.allowed, true);
  assert.equal(second.remaining, 0);

  clock += 1000;
  const blocked = limiter.check("ip:1");
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSec, 8);

  clock += 9000;
  const afterWindow = limiter.check("ip:1");
  assert.equal(afterWindow.allowed, true);
});
