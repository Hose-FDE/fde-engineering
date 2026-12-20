import test from "node:test";
import assert from "node:assert/strict";
import {
  businessDate,
  centsToInput,
  emptyFilters,
  filterReviews,
  moneyToCents,
  parseReviews,
  reviewInputSchema,
} from "./domain.ts";
import type { Review } from "./domain.ts";

test("金额精确转换到整数分并支持边界", () => {
  assert.equal(moneyToCents("0.01"), 1);
  assert.equal(moneyToCents("1.1"), 110);
  assert.equal(moneyToCents("99999999.99"), 9_999_999_999);
  assert.equal(moneyToCents(" 12.30 "), 1230);
  assert.equal(centsToInput(1230), "12.30");
});
test("拒绝空值、负数、浮点误差来源与超界金额", () => {
  for (const value of ["", "0", "-1", "0.001", "1e3", "NaN", "100000000", "1,000", ".1", "1."]) {
    assert.throws(() => moneyToCents(value), Error, value);
  }
});
const base: Review = {
  id: "RV-TEST",
  customer: "星河科技",
  subject: "二期交付",
  owner: "林知远",
  status: "pending",
  amountCents: 100,
  note: "",
  createdAt: "2026-12-19T16:00:00Z",
  updatedAt: "2026-12-19T16:00:00Z",
};
test("日期筛选使用上海时区并包含起止边界", () => {
  assert.equal(businessDate("2026-12-19T16:00:00Z"), "2026-12-20");
  const last = { ...base, id: "LAST", createdAt: "2026-12-20T15:59:59Z" };
  const next = { ...base, id: "NEXT", createdAt: "2026-12-20T16:00:00Z" };
  assert.deepEqual(
    filterReviews([base, last, next], {
      ...emptyFilters,
      from: "2026-12-20",
      to: "2026-12-20",
    }).map((item) => item.id),
    ["RV-TEST", "LAST"],
  );
});
test("搜索、状态、日期组合过滤；倒置范围返回空结果", () => {
  const records = [base, { ...base, id: "OTHER", status: "approved" as const }];
  assert.equal(
    filterReviews(records, {
      ...emptyFilters,
      search: "  星河 ",
      status: "pending",
      from: "2026-12-20",
    }).length,
    1,
  );
  assert.equal(filterReviews(records, { ...emptyFilters, search: "rv-test" }).length, 1);
  assert.equal(
    filterReviews(records, { ...emptyFilters, from: "2026-12-21", to: "2026-12-20" }).length,
    0,
  );
  assert.equal(filterReviews(records, { ...emptyFilters, search: "不存在" }).length, 0);
});
test("表单输入和缓存都经过运行时校验", () => {
  assert.equal(
    reviewInputSchema.safeParse({
      customer: "客户",
      subject: "事项",
      owner: "张三",
      amount: "0.001",
      status: "pending",
      note: "",
    }).success,
    false,
  );
  assert.deepEqual(parseReviews(JSON.stringify([base])), [base]);
  assert.throws(() => parseReviews('[{"id":"bad"}]'));
});
