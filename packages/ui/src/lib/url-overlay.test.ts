import test from "node:test";
import assert from "node:assert/strict";
import { readOverlayParam, writeOverlayParam } from "./url-overlay.ts";

test("readOverlayParam 读取有效参数并过滤空白值", () => {
  assert.equal(readOverlayParam("?detail=RV-202601&tab=all", "detail"), "RV-202601");
  assert.equal(readOverlayParam("?detail=   ", "detail"), null);
  assert.equal(readOverlayParam("", "detail"), null);
  assert.equal(readOverlayParam("?other=1", "detail"), null);
});

test("writeOverlayParam 更新或移除参数且保留其余 query 与 hash", () => {
  assert.equal(
    writeOverlayParam("http://127.0.0.1:3100/reviews?q=star#top", "detail", "RV-202601"),
    "/reviews?q=star&detail=RV-202601#top",
  );
  assert.equal(
    writeOverlayParam("/reviews?q=star&detail=RV-202601#top", "detail", "RV-202602"),
    "/reviews?q=star&detail=RV-202602#top",
  );
  assert.equal(
    writeOverlayParam("/reviews?q=star&detail=RV-202601#top", "detail", null),
    "/reviews?q=star#top",
  );
  assert.equal(writeOverlayParam("/reviews?detail=RV-202601", "detail", "   "), "/reviews");
});
