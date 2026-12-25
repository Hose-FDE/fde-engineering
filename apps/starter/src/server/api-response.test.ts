import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import {
  ApiError,
  buildErrorEnvelope,
  buildSuccessEnvelope,
  parseWithSchema,
  resolveRequestId,
  runApiHandler,
} from "./api-response.ts";

test("resolveRequestId accepts safe incoming id or generates UUID", () => {
  const h1 = new Headers({ "x-request-id": "req_123456-ab" });
  assert.equal(resolveRequestId(h1), "req_123456-ab");
  const h2 = new Headers({ "x-request-id": "bad id!@#" });
  assert.notEqual(resolveRequestId(h2), "bad id!@#");
  assert.equal(resolveRequestId().length >= 30, true);
});

test("envelopes conform to ok/data/error/requestId contract", () => {
  assert.deepEqual(buildSuccessEnvelope({ id: 1 }, "req_123456"), {
    ok: true,
    data: { id: 1 },
    requestId: "req_123456",
  });
  assert.deepEqual(buildErrorEnvelope("UNAUTHORIZED", "请先登录", "req_123456"), {
    ok: false,
    error: { code: "UNAUTHORIZED", message: "请先登录" },
    requestId: "req_123456",
  });
});

test("parseWithSchema throws typed ApiError on invalid input", () => {
  const schema = z.object({ name: z.string().min(2, "名称至少 2 个字") });
  assert.deepEqual(parseWithSchema(schema, { name: "合思" }), { name: "合思" });
  assert.throws(
    () => parseWithSchema(schema, { name: "a" }),
    (err: unknown) =>
      err instanceof ApiError && err.status === 400 && err.code === "VALIDATION_ERROR",
  );
});

test("runApiHandler hides unknown error details and logs them with request id", async () => {
  const originalError = console.error;
  const originalSecret = process.env.APP_SESSION_SECRET;
  const logged: string[] = [];
  process.env.APP_SESSION_SECRET = "known-secret-value-123456";
  console.error = (message?: unknown) => logged.push(String(message));
  try {
    const response = await runApiHandler(new Headers({ "x-request-id": "req_123456" }), () => {
      throw new Error("token=known-secret-value-123456 at /app/private/config");
    });
    const body = (await response.json()) as {
      error: { message: string };
      requestId: string;
    };
    assert.equal(response.status, 500);
    assert.equal(body.error.message, "服务内部错误");
    assert.equal(body.requestId, "req_123456");
    assert.equal(logged.length, 1);
    assert.match(logged[0] ?? "", /req_123456/);
    assert.doesNotMatch(logged[0] ?? "", /known-secret-value-123456/);
  } finally {
    console.error = originalError;
    if (originalSecret === undefined) delete process.env.APP_SESSION_SECRET;
    else process.env.APP_SESSION_SECRET = originalSecret;
  }
});
