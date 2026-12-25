"use client";

import { CheckCheck, CircleDollarSign, ClipboardList, Clock3 } from "lucide-react";
import { MetricGrid } from "@fde/ui/components/metric-grid";
import type { MetricItem } from "@fde/ui/components/metric-grid";
import { formatAmount } from "./domain";

export type ReviewSummary = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  totalAmountCents: number;
};

export function ReviewMetrics({ summary }: { summary: ReviewSummary }) {
  const metrics: MetricItem[] = [
    {
      id: "total",
      label: "全部审核记录",
      value: String(summary.total).padStart(2, "0"),
      detail: "当前工作空间记录总数",
      icon: ClipboardList,
      tone: "primary",
    },
    {
      id: "pending",
      label: "待处理事项",
      value: String(summary.pending).padStart(2, "0"),
      detail: "待负责人复核确认",
      icon: Clock3,
      tone: "warning",
    },
    {
      id: "approved",
      label: "已通过记录",
      value: String(summary.approved).padStart(2, "0"),
      detail: "已完成复核并归档",
      icon: CheckCheck,
      tone: "success",
    },
    {
      id: "amount",
      label: "审核金额合计",
      value: formatAmount(summary.totalAmountCents),
      detail: "币种：人民币（CNY）",
      icon: CircleDollarSign,
      tone: "accent",
      compactValue: true,
    },
  ];
  return <MetricGrid items={metrics} />;
}
