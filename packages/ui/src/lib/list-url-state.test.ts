import test from "node:test";
import assert from "node:assert/strict";
import { readListUrlParams, writeListUrlParams } from "./list-url-state.ts";

test("readListUrlParams 与 writeListUrlParams 保留其他参数且清理默认值", () => {
  const parsed = readListUrlParams("?q=星河&page=2&pageSize=20&sort=amountCents&order=desc");
  assert.deepEqual(parsed, {
    q: "星河",
    status: "all",
    from: "",
    to: "",
    page: 2,
    pageSize: 20,
    sort: "amountCents",
    order: "desc",
  });

  assert.equal(
    writeListUrlParams("/reviews?detail=RV-1&q=星河&page=2", { page: 1, q: "", status: "pending" }),
    "/reviews?detail=RV-1&status=pending",
  );
  assert.equal(readListUrlParams("?page=-3&pageSize=999").page, 1);
  assert.equal(readListUrlParams("?page=-3&pageSize=999").pageSize, 6);
});
