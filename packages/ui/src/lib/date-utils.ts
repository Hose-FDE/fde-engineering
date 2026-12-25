export type CalendarCell = {
  date: string; // YYYY-MM-DD
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
};

export type DatePreset = {
  id: string;
  label: string;
  from: string;
  to: string;
};

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDateString(value: string): boolean {
  const match = DATE_PATTERN.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

export function formatDateParts(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseDateParts(value: string): { year: number; month: number; day: number } | null {
  if (!isValidDateString(value)) return null;
  const [year, month, day] = value.trim().split("-").map(Number);
  return { year: year!, month: month!, day: day! };
}

export function getTodayDateString(timeZone = "Asia/Shanghai"): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const pick = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${pick("year")}-${pick("month")}-${pick("day")}`;
}

export function addDays(dateStr: string, deltaDays: number): string {
  const parts = parseDateParts(dateStr);
  if (!parts) return dateStr;
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + deltaDays));
  return formatDateParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function shiftMonth(
  year: number,
  month: number,
  deltaMonths: number,
): { year: number; month: number } {
  const dt = new Date(Date.UTC(year, month - 1 + deltaMonths, 1));
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1 };
}

/** 生成 6 行 × 7 列（共 42 格）的月历网格，默认周一为每周首日。 */
export function getMonthCalendarDays(
  year: number,
  month: number,
  todayStr: string = getTodayDateString(),
  weekStartsOn: 0 | 1 = 1,
): CalendarCell[] {
  const firstDayOfWeek = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const leading = (firstDayOfWeek - weekStartsOn + 7) % 7;
  const startUtc = Date.UTC(year, month - 1, 1 - leading);
  const cells: CalendarCell[] = [];
  for (let index = 0; index < 42; index += 1) {
    const dt = new Date(startUtc + index * 86_400_000);
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    const d = dt.getUTCDate();
    const date = formatDateParts(y, m, d);
    cells.push({
      date,
      day: d,
      inCurrentMonth: y === year && m === month,
      isToday: date === todayStr,
    });
  }
  return cells;
}

export function isDateInRange(dateStr: string, from: string, to: string): boolean {
  if (!from || !to) return false;
  const [start, end] = from <= to ? [from, to] : [to, from];
  return dateStr >= start && dateStr <= end;
}

export function buildPresetDateRanges(referenceDateStr: string): DatePreset[] {
  const parts = parseDateParts(referenceDateStr) ?? { year: 2026, month: 12, day: 20 };
  const ref = formatDateParts(parts.year, parts.month, parts.day);
  const thisMonthStart = formatDateParts(parts.year, parts.month, 1);
  const thisMonthEndDt = new Date(Date.UTC(parts.year, parts.month, 0));
  const thisMonthEnd = formatDateParts(
    thisMonthEndDt.getUTCFullYear(),
    thisMonthEndDt.getUTCMonth() + 1,
    thisMonthEndDt.getUTCDate(),
  );
  const prevMonth = shiftMonth(parts.year, parts.month, -1);
  const prevMonthStart = formatDateParts(prevMonth.year, prevMonth.month, 1);
  const prevMonthEndDt = new Date(Date.UTC(prevMonth.year, prevMonth.month, 0));
  const prevMonthEnd = formatDateParts(
    prevMonthEndDt.getUTCFullYear(),
    prevMonthEndDt.getUTCMonth() + 1,
    prevMonthEndDt.getUTCDate(),
  );
  return [
    { id: "today", label: "今天", from: ref, to: ref },
    { id: "last-7", label: "近 7 天", from: addDays(ref, -6), to: ref },
    { id: "last-30", label: "近 30 天", from: addDays(ref, -29), to: ref },
    { id: "this-month", label: "本月", from: thisMonthStart, to: thisMonthEnd },
    { id: "prev-month", label: "上月", from: prevMonthStart, to: prevMonthEnd },
  ];
}

export function isValidTimeString(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

/** 生成带省略号的分页页码序列（1-based）。 */
export function getPaginationItems(currentPage: number, totalPages: number): (number | "...")[] {
  if (totalPages <= 0) return [1];
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const page = Math.max(1, Math.min(totalPages, currentPage));
  const items: (number | "...")[] = [1];
  if (page > 3) items.push("...");
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  for (let i = start; i <= end; i += 1) items.push(i);
  if (page < totalPages - 2) items.push("...");
  items.push(totalPages);
  return items;
}
