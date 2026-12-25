import test from "node:test";
import assert from "node:assert/strict";
import { applyFilterRules } from "./filter-rules.ts";

const sample = [
  { id: "1", customer: "星河科技", amount: 186000, note: "二期交付" },
  { id: "2", customer: "青禾制造", amount: 68500, note: "" },
  { id: "3", customer: "远山集团", amount: 128000, note: "待补充" },
];

const getField = (row: (typeof sample)[number], field: string) =>
  row[field as keyof (typeof sample)[number]];

test("applyFilterRules 支持 AND/OR、文本、空值与数值条件", () => {
  assert.deepEqual(
    applyFilterRules(
      sample,
      [{ id: "r1", field: "note", operator: "empty", value: "" }],
      getField,
    ).map((r) => r.id),
    ["2"],
  );
  assert.deepEqual(
    applyFilterRules(
      sample,
      [
        { id: "r1", field: "amount", operator: "gt", value: "100000" },
        { id: "r2", field: "customer", operator: "contains", value: "星河" },
      ],
      getField,
      "and",
    ).map((r) => r.id),
    ["1"],
  );
  assert.deepEqual(
    applyFilterRules(
      sample,
      [
        { id: "r1", field: "customer", operator: "equals", value: "青禾制造" },
        { id: "r2", field: "amount", operator: "gt", value: "150000" },
      ],
      getField,
      "or",
    ).map((r) => r.id),
    ["1", "2"],
  );
});
