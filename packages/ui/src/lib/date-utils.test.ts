import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  buildPresetDateRanges,
  getMonthCalendarDays,
  getPaginationItems,
  isDateInRange,
  isValidDateString,
  isValidTimeString,
  shiftMonth,
} from "./date-utils.ts";

test("日期校验、偏移与月历生成正确", () => {
  assert.equal(isValidDateString("2026-12-20"), true);
  assert.equal(isValidDateString("2026-02-29"), false);
  assert.equal(isValidDateString("2024-02-29"), true);
  assert.equal(addDays("2026-12-20", -6), "2026-12-14");
  assert.deepEqual(shiftMonth(2026, 12, 1), { year: 2027, month: 1 });
  assert.deepEqual(shiftMonth(2026, 1, -1), { year: 2025, month: 12 });

  const cells = getMonthCalendarDays(2026, 12, "2026-12-20", 1);
  assert.equal(cells.length, 42);
  assert.equal(cells.filter((cell) => cell.inCurrentMonth).length, 31);
  assert.equal(cells.find((cell) => cell.isToday)?.date, "2026-12-20");
});

test("区间判断、快捷范围与时间校验正确", () => {
  assert.equal(isDateInRange("2026-12-15", "2026-12-14", "2026-12-20"), true);
  assert.equal(isDateInRange("2026-12-21", "2026-12-14", "2026-12-20"), false);
  const presets = buildPresetDateRanges("2026-12-20");
  assert.deepEqual(
    presets.find((item) => item.id === "last-7"),
    { id: "last-7", label: "近 7 天", from: "2026-12-14", to: "2026-12-20" },
  );
  assert.deepEqual(
    presets.find((item) => item.id === "prev-month"),
    { id: "prev-month", label: "上月", from: "2026-11-01", to: "2026-11-30" },
  );
  assert.equal(isValidTimeString("09:30"), true);
  assert.equal(isValidTimeString("24:00"), false);
});

test("getPaginationItems 生成紧凑带省略号页码", () => {
  assert.deepEqual(getPaginationItems(1, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(getPaginationItems(1, 10), [1, 2, "...", 10]);
  assert.deepEqual(getPaginationItems(5, 10), [1, "...", 4, 5, 6, "...", 10]);
  assert.deepEqual(getPaginationItems(10, 10), [1, "...", 9, 10]);
});
