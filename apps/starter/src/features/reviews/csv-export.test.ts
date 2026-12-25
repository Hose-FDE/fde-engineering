import test from "node:test";
import assert from "node:assert/strict";
import { buildReviewsCsv, escapeCsvCell } from "./csv-export.ts";
import type { Review } from "./domain.ts";

test("escapeCsvCell 转义引号并防护公式注入", () => {
  assert.equal(escapeCsvCell('普通"文本"'), '"普通""文本"""');
  assert.equal(escapeCsvCell("=SUM(A1:A2)"), '"\'=SUM(A1:A2)"');
  assert.equal(escapeCsvCell("+123"), '"\'+123"');
  assert.equal(escapeCsvCell("-cmd"), '"\'-cmd"');
  assert.equal(escapeCsvCell("@evil"), '"\'@evil"');
});

test("buildReviewsCsv 输出带 UTF-8 BOM 的标准 CSV 内容", () => {
  const sample: Review[] = [
    {
      id: "RV-001",
      customer: "星河科技",
      subject: "平台二期",
      owner: "林知远",
      amountCents: 12345,
      status: "approved",
      note: "=危险备注",
      createdAt: "2026-12-20T02:00:00Z",
      updatedAt: "2026-12-20T02:00:00Z",
    },
  ];
  const csv = buildReviewsCsv(sample);
  assert.equal(csv.startsWith("\uFEFF"), true);
  assert.match(csv, /"RV-001","星河科技","平台二期","已通过","123.45","林知远","'=危险备注"/);
});
