import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAuditLogsCsv,
  computeAuditDiff,
  emptyAuditFilters,
  filterAuditLogs,
  initialAuditLogs,
  isSensitiveField,
} from "./audit-domain.ts";

test("isSensitiveField detects credential and PII fields case-insensitively", () => {
  assert.equal(isSensitiveField("password"), true);
  assert.equal(isSensitiveField("webhookSecret"), true);
  assert.equal(isSensitiveField("api_key"), true);
  assert.equal(isSensitiveField("phone"), true);
  assert.equal(isSensitiveField("idNumber"), true);
  assert.equal(isSensitiveField("tenantName"), false);
});

test("computeAuditDiff redacts sensitive values and marks changed fields", () => {
  const rows = computeAuditDiff(
    { status: "待审核", phone: "138-0013-0000", webhookSecret: "old" },
    { status: "已通过", phone: "138-0013-8002", webhookSecret: "new" },
  );
  const statusRow = rows.find((r) => r.field === "status");
  assert.deepEqual(statusRow, {
    field: "status",
    before: "待审核",
    after: "已通过",
    changed: true,
    redacted: false,
  });
  const phoneRow = rows.find((r) => r.field === "phone");
  assert.equal(phoneRow?.before, "******");
  assert.equal(phoneRow?.after, "******");
  assert.equal(phoneRow?.redacted, true);
  assert.equal(phoneRow?.changed, true);

  const secretRow = rows.find((r) => r.field === "webhookSecret");
  assert.equal(secretRow?.before, "******");
  assert.equal(secretRow?.after, "******");
});

test("filterAuditLogs filters by result, action, date range, and query", () => {
  const denied = filterAuditLogs(initialAuditLogs, { ...emptyAuditFilters, result: "denied" });
  assert.equal(denied.length, 1);
  assert.equal(denied[0]?.actor, "沈嘉宁");

  const configOnly = filterAuditLogs(initialAuditLogs, { ...emptyAuditFilters, action: "config" });
  assert.equal(configOnly.length, 2);

  const dateFiltered = filterAuditLogs(initialAuditLogs, {
    ...emptyAuditFilters,
    from: "2026-12-20",
    to: "2026-12-20",
  });
  assert.equal(dateFiltered.length, 3);

  const invalidRange = filterAuditLogs(initialAuditLogs, {
    ...emptyAuditFilters,
    from: "2026-12-22",
    to: "2026-12-20",
  });
  assert.equal(invalidRange.length, 0);
});

test("buildAuditLogsCsv guards formula injection and includes BOM", () => {
  const csv = buildAuditLogsCsv([
    {
      ...initialAuditLogs[0]!,
      summary: "=cmd|'/C calc'!A0",
    },
  ]);
  assert.equal(csv.startsWith("\uFEFF"), true);
  assert.equal(csv.includes("\"'=cmd|'/C calc'!A0\""), true);
});
