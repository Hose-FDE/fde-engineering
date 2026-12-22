import test from "node:test";
import assert from "node:assert/strict";
import {
  clampColumnSize,
  DEFAULT_MAX_COLUMN_SIZE,
  DEFAULT_MIN_COLUMN_SIZE,
  parseColumnSizes,
} from "./column-sizing.ts";

test("parseColumnSizes 过滤非对象、越界与非有限数值", () => {
  assert.deepEqual(parseColumnSizes("[]"), {});
  assert.deepEqual(parseColumnSizes("null"), {});
  assert.deepEqual(
    parseColumnSizes(
      JSON.stringify({
        ok: 240,
        min: DEFAULT_MIN_COLUMN_SIZE,
        max: DEFAULT_MAX_COLUMN_SIZE,
        tooSmall: DEFAULT_MIN_COLUMN_SIZE - 1,
        tooLarge: DEFAULT_MAX_COLUMN_SIZE + 1,
        badType: "200",
      }),
    ),
    { ok: 240, min: DEFAULT_MIN_COLUMN_SIZE, max: DEFAULT_MAX_COLUMN_SIZE },
  );
  assert.throws(() => parseColumnSizes("{bad-json"));
});

test("clampColumnSize 按自定义或默认范围钳制列宽", () => {
  assert.equal(clampColumnSize(40), DEFAULT_MIN_COLUMN_SIZE);
  assert.equal(clampColumnSize(900), DEFAULT_MAX_COLUMN_SIZE);
  assert.equal(clampColumnSize(180, 120, 320), 180);
  assert.equal(clampColumnSize(80, 120, 320), 120);
  assert.equal(clampColumnSize(500, 120, 320), 320);
});
