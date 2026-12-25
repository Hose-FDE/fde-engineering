import type { Review } from "./domain.ts";
import { centsToInput, statuses } from "./domain.ts";

/** 防护 CSV 公式注入（=、+、-、@、Tab、CR 开头单元格前置单引号）并按 RFC 4180 转义。 */
export function escapeCsvCell(raw: string): string {
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(raw);
  const safe = needsFormulaGuard ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function buildReviewsCsv(records: readonly Review[]): string {
  const header = [
    "记录编号",
    "客户名称",
    "审核事项",
    "状态",
    "金额（元）",
    "负责人",
    "备注",
    "创建时间",
  ];
  const rows = records.map((record) =>
    [
      record.id,
      record.customer,
      record.subject,
      statuses[record.status].label,
      centsToInput(record.amountCents),
      record.owner,
      record.note,
      record.createdAt,
    ]
      .map((cell) => escapeCsvCell(cell))
      .join(","),
  );
  return `\uFEFF${[header.map(escapeCsvCell).join(","), ...rows].join("\r\n")}`;
}
