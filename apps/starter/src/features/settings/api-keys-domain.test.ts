import assert from "node:assert/strict";
import test from "node:test";
import { getApiKeyStatus, initialSystemApiKeys } from "./api-keys-domain.ts";

test("getApiKeyStatus reflects active, disabled, expired, and revoked states", () => {
  assert.equal(getApiKeyStatus(initialSystemApiKeys[0]!, "2026-12-20").label, "生效中");
  assert.equal(getApiKeyStatus(initialSystemApiKeys[2]!, "2026-12-20").label, "已停用");
  assert.equal(
    getApiKeyStatus({ ...initialSystemApiKeys[0]!, expiresAt: "2026-12-19" }, "2026-12-20").label,
    "已过期",
  );
  assert.equal(
    getApiKeyStatus({ ...initialSystemApiKeys[0]!, revoked: true }, "2026-12-20").label,
    "已吊销",
  );
});
