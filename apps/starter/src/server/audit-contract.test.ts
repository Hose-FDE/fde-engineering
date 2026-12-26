import assert from "node:assert/strict";
import test from "node:test";
import {
  createAuditEvent,
  listAuditEventsForTenant,
  writeAuditEvent,
  type AuditEvent,
  type AuditEventStore,
} from "./audit-contract.ts";

const context = {
  tenantId: "tenant-a",
  actorId: "user-7",
  actorName: "Lin",
  requestId: "req_123456",
};

test("createAuditEvent uses trusted context and server time, then applies field allowlist", () => {
  const event = createAuditEvent(
    context,
    {
      type: "api_key.issued",
      resourceType: "api-key",
      resourceId: "key-1",
      result: "success",
      fields: {
        keyId: "key-1",
        scope: "read",
        expiresAt: "2027-01-01T00:00:00Z",
        token: "never-store-this",
        unapprovedValue: "drop-this",
      },
    },
    () => new Date("2026-12-26T12:00:00.000Z"),
  );

  assert.equal(event.tenantId, context.tenantId);
  assert.equal(event.actorId, context.actorId);
  assert.equal(event.requestId, context.requestId);
  assert.equal(event.occurredAt, "2026-12-26T12:00:00.000Z");
  assert.deepEqual(event.fields, {
    keyId: "key-1",
    scope: "read",
    expiresAt: "2027-01-01T00:00:00Z",
  });
  assert.equal(JSON.stringify(event).includes("never-store-this"), false);
});

test("writeAuditEvent passes only the sanitized record to append", async () => {
  let stored: AuditEvent | undefined;
  const store: AuditEventStore = {
    async append(event) {
      stored = event;
    },
    async listByTenant() {
      return [];
    },
  };

  const result = await writeAuditEvent(store, context, {
    type: "approval.decided",
    resourceType: "approval",
    resourceId: "approval-2",
    result: "success",
    fields: {
      approvalId: "approval-2",
      decision: "approved",
      comment: { text: "unsupported nested value" },
    },
  });

  assert.deepEqual(stored, result);
  assert.deepEqual(result.fields, { approvalId: "approval-2", decision: "approved" });
});

test("listAuditEventsForTenant removes records returned for another tenant", async () => {
  const tenantA = createAuditEvent(context, {
    type: "audit.viewed",
    resourceType: "audit-log",
    resourceId: "query-1",
    result: "success",
  });
  const tenantB = createAuditEvent(
    { ...context, tenantId: "tenant-b" },
    {
      type: "audit.viewed",
      resourceType: "audit-log",
      resourceId: "query-2",
      result: "success",
    },
  );
  const store: AuditEventStore = {
    async append() {},
    async listByTenant() {
      return [tenantA, tenantB];
    },
  };

  assert.deepEqual(await listAuditEventsForTenant(store, "tenant-a"), [tenantA]);
});
