"use client";

import { useState } from "react";
import { CheckCircle2, CircleDashed, Clock3, XCircle } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import { Label } from "@fde/ui/components/label";
import { StatusPill } from "@fde/ui/components/status-pill";
import type { StatusTone } from "@fde/ui/components/status-pill";
import { Textarea } from "@fde/ui/components/textarea";
import { cn } from "@fde/ui/lib/utils";

export type ApprovalStepState = "completed" | "current" | "rejected" | "pending";

export type ApprovalStep = {
  id: string;
  title: string;
  assignee: string;
  role?: string;
  state: ApprovalStepState;
  actedAt?: string;
  comment?: string;
};

const stepMeta: Record<
  ApprovalStepState,
  {
    label: string;
    tone: StatusTone;
    icon: typeof CheckCircle2;
    iconClass: string;
  }
> = {
  completed: {
    label: "已完成",
    tone: "success",
    icon: CheckCircle2,
    iconClass: "text-emerald-600 dark:text-emerald-400",
  },
  current: {
    label: "待处理",
    tone: "warning",
    icon: Clock3,
    iconClass: "text-amber-600 dark:text-amber-400",
  },
  rejected: {
    label: "已退回",
    tone: "error",
    icon: XCircle,
    iconClass: "text-rose-600 dark:text-rose-400",
  },
  pending: {
    label: "未开始",
    tone: "neutral",
    icon: CircleDashed,
    iconClass: "text-muted-foreground",
  },
};

/**
 * 审批进度展示区块（纯展示组件，不包含审批引擎）。
 * 每个节点同时通过图标、状态文字胶囊与时间线位置表达进度。
 */
export function ApprovalTimeline({
  steps,
  className,
}: {
  steps: ApprovalStep[];
  className?: string;
}) {
  return (
    <ol data-slot="approval-timeline" aria-label="审批进度" className={cn("space-y-4", className)}>
      {steps.map((step, index) => {
        const meta = stepMeta[step.state];
        const Icon = meta.icon;
        const isLast = index === steps.length - 1;
        return (
          <li key={step.id} className="relative flex gap-3 pb-1">
            {!isLast && (
              <span
                aria-hidden="true"
                className="absolute top-6 bottom-0 left-[9px] w-px bg-border"
              />
            )}
            <Icon aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", meta.iconClass)} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">{step.title}</p>
                <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
              </div>
              <p className="text-xs text-muted-foreground">
                {step.assignee}
                {step.role ? ` · ${step.role}` : ""}
                {step.actedAt ? (
                  <>
                    {" · "}
                    <DateTimeText value={step.actedAt} />
                  </>
                ) : null}
              </p>
              {step.comment && (
                <p className="rounded-lg bg-muted/70 px-3 py-2 text-xs leading-5 text-foreground">
                  {step.comment}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * 审批动作栏区块：只收集审批意见并向上触发回调，真实权限与状态流转由应用/服务端执行。
 */
export function ApprovalActionBar({
  status,
  canApprove = true,
  disabledReason,
  onDecision,
  commentId = "approval-comment",
  className,
}: {
  status: "pending" | "approved" | "rejected";
  canApprove?: boolean;
  disabledReason?: string;
  onDecision: (decision: "approved" | "rejected", comment: string) => void;
  commentId?: string;
  className?: string;
}) {
  const [comment, setComment] = useState("");
  const submit = (decision: "approved" | "rejected") => {
    if (!canApprove) return;
    onDecision(decision, comment.trim());
    setComment("");
  };
  return (
    <div
      data-slot="approval-action-bar"
      className={cn("space-y-3 rounded-xl border bg-muted/40 p-4", className)}
    >
      <div className="space-y-1.5">
        <Label htmlFor={commentId} className="text-xs font-medium">
          审批意见
          <span className="font-normal text-muted-foreground">（选填）</span>
        </Label>
        <Textarea
          id={commentId}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          disabled={!canApprove}
          maxLength={300}
          placeholder="填写核对结论、退回原因或补充说明…"
          className="min-h-20 bg-card text-xs"
        />
      </div>
      {!canApprove && (
        <p className="text-xs text-muted-foreground">
          {disabledReason ?? "当前角色无审批权限，仅可查看审批记录。"}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-muted-foreground">
          当前状态：{status === "pending" ? "待审核" : status === "approved" ? "已通过" : "已退回"}
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canApprove}
            onClick={() => submit("rejected")}
          >
            退回
          </Button>
          <Button type="button" size="sm" disabled={!canApprove} onClick={() => submit("approved")}>
            通过
          </Button>
        </div>
      </div>
    </div>
  );
}
