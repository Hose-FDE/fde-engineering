import { z } from "zod";

export const statusSchema = z.enum(["pending", "approved", "rejected"]);
export type ReviewStatus = z.infer<typeof statusSchema>;
export const statuses = {
  pending: { label: "待审核", tone: "warning" },
  approved: { label: "已通过", tone: "success" },
  rejected: { label: "已退回", tone: "error" },
} as const;

const moneyPattern = /^\d{1,8}(?:\.\d{1,2})?$/;
/** 金额始终以整数分存储，禁止浮点数乘 100 后取整。 */
export function moneyToCents(input: string): number {
  const value = input.trim();
  if (!moneyPattern.test(value)) throw new Error("金额应为最多八位整数、两位小数的正数");
  const [integer, fraction = ""] = value.split(".");
  const cents = Number(integer) * 100 + Number(fraction.padEnd(2, "0"));
  if (cents <= 0) throw new Error("金额必须大于 0");
  return cents;
}

export function centsToInput(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

export function formatAmount(cents: number): string {
  const [integer, fraction] = centsToInput(cents).split(".");
  return `¥${Number(integer).toLocaleString("zh-CN")}.${fraction}`;
}

export const reviewInputSchema = z.object({
  customer: z.string().trim().min(2, "客户名称至少 2 个字").max(60, "客户名称最多 60 个字"),
  subject: z.string().trim().min(2, "事项至少 2 个字").max(100, "事项最多 100 个字"),
  owner: z.string().trim().min(2, "负责人至少 2 个字").max(30, "负责人最多 30 个字"),
  amount: z
    .string()
    .trim()
    .refine((value) => {
      try {
        moneyToCents(value);
        return true;
      } catch {
        return false;
      }
    }, "请输入 0.01–99,999,999.99 之间的金额，最多两位小数"),
  status: statusSchema,
  note: z.string().trim().max(500, "备注最多 500 个字"),
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;

export const reviewSchema = z.object({
  id: z.string(),
  customer: z.string(),
  subject: z.string(),
  owner: z.string(),
  amountCents: z.number().int().positive().max(9_999_999_999),
  status: statusSchema,
  note: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Review = z.infer<typeof reviewSchema>;
export function parseReviews(raw: string): Review[] {
  return z.array(reviewSchema).parse(JSON.parse(raw));
}

export type ReviewFilters = {
  search: string;
  status: ReviewStatus | "all";
  from: string;
  to: string;
};
export const emptyFilters: ReviewFilters = { search: "", status: "all", from: "", to: "" };

/** 业务日期统一为上海时区，起止日期均包含当天。 */
export function businessDate(value: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const part = (name: string) => parts.find((item) => item.type === name)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function filterReviews(records: Review[], filters: ReviewFilters): Review[] {
  if (filters.from && filters.to && filters.from > filters.to) return [];
  const query = filters.search.trim().toLocaleLowerCase("zh-CN");
  return records.filter((record) => {
    const date = businessDate(record.createdAt);
    return (
      (!query ||
        [record.id, record.customer, record.subject, record.owner].some((value) =>
          value.toLocaleLowerCase("zh-CN").includes(query),
        )) &&
      (filters.status === "all" || record.status === filters.status) &&
      (!filters.from || date >= filters.from) &&
      (!filters.to || date <= filters.to)
    );
  });
}
