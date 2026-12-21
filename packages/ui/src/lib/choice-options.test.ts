import test from "node:test";
import assert from "node:assert/strict";
import { filterChoiceOptions, groupChoiceOptions } from "./choice-options.ts";
import type { ChoiceOption } from "./choice-options.ts";

const sample: ChoiceOption[] = [
  { value: "a", label: "林知远", group: "交付一组", keywords: "lin" },
  { value: "b", label: "周予安", group: "交付二组", keywords: "zhou" },
  { value: "c", label: "陈一诺", group: "交付一组", keywords: "chen" },
  { value: "u", label: "未分组项" },
];

test("groupChoiceOptions 按首次出现顺序归并同组选项", () => {
  assert.deepEqual(
    groupChoiceOptions(sample).map((item) => item.value),
    ["u", "a", "c", "b"],
  );
});

test("filterChoiceOptions 支持大小写无关的 label/group/keywords 过滤并保留分组归并", () => {
  assert.deepEqual(
    filterChoiceOptions(sample, "  ZHOU ").map((item) => item.value),
    ["b"],
  );
  assert.deepEqual(
    filterChoiceOptions(sample, "交付一组").map((item) => item.value),
    ["a", "c"],
  );
  assert.deepEqual(filterChoiceOptions(sample, "不存在"), []);
});
