"use client";

import { CheckCheck, CircleDollarSign, ClipboardList, Clock3 } from "lucide-react";
import { cn } from "@fde/ui/lib/utils";
import { formatAmount } from "./domain";

export type ReviewSummary = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  totalAmountCents: number;
};

export function ReviewMetrics({ summary }: { summary: ReviewSummary }) {
  const metrics = [
    {
      label: "全部审核记录",
      value: String(summary.total).padStart(2, "0"),
      detail: "覆盖标准列表与编辑流程",
      icon: ClipboardList,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "待处理事项",
      value: String(summary.pending).padStart(2, "0"),
      detail: "等待负责人确认与审核",
      icon: Clock3,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "已通过记录",
      value: String(summary.approved).padStart(2, "0"),
      detail: "审核完成，可进入交付",
      icon: CheckCheck,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "审核金额合计",
      value: formatAmount(summary.totalAmountCents),
      detail: "全量演示数据 · 人民币",
      icon: CircleDollarSign,
      color: "text-violet-600 bg-violet-50",
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {metrics.map(({ label, value, detail, icon: Icon, color }) => (
        <div key={label} className="rounded-xl border bg-white p-5 shadow-[0_2px_4px_#192d4b03]">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">{label}</p>
            <span className={cn("rounded-lg p-2", color)}>
              <Icon className="size-4" />
            </span>
          </div>
          <p
            className={cn(
              "mt-4 font-semibold tracking-tight tabular-nums",
              label === "审核金额合计" ? "text-base sm:text-2xl" : "text-3xl",
            )}
          >
            {value}
          </p>
          <p className="mt-2 text-[11px] text-muted-foreground">{detail}</p>
        </div>
      ))}
    </div>
  );
}
