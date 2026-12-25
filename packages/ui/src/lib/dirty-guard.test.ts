import test from "node:test";
import assert from "node:assert/strict";
import { isDirtySnapshot } from "./dirty-guard.ts";

test("isDirtySnapshot 在值一致或改回原值时返回 false", () => {
  const initial = { customer: "星河科技", amount: "100.00", note: "" };
  assert.equal(isDirtySnapshot(initial, { ...initial }), false);
  assert.equal(
    isDirtySnapshot(initial, { amount: "100.00", note: "", customer: "星河科技" }),
    false,
  );
});

test("isDirtySnapshot 识别字段改动与新增键", () => {
  const initial: Record<string, string | undefined> = { customer: "星河科技", note: "" };
  assert.equal(isDirtySnapshot(initial, { customer: "星河科技二期", note: "" }), true);
  assert.equal(isDirtySnapshot(initial, { customer: "星河科技", note: "", extra: "x" }), true);
});
