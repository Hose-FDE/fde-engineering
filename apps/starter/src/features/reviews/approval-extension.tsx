"use client";

import { useState } from "react";
import { ApprovalActionBar, ApprovalTimeline } from "@fde/ui/components/approval-block";
import type { ApprovalStep } from "@fde/ui/components/approval-block";
import { DetailSection } from "@fde/ui/components/detail-section";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import type { Review, ReviewStatus } from "./domain";

const STORAGE_KEY = "fde.demo.review-approvals.v1";
const EMPTY_MAP: Record<string, ApprovalStep[]> = {};

function parseApprovalMap(raw: string): Record<string, ApprovalStep[]> {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, ApprovalStep[]>;
  } catch {
    return {};
  }
}

function buildDefaultSteps(record: Review): ApprovalStep[] {
  return [
    {
      id: `${record.id}-submit`,
      title: "提交审核申请",
      assignee: record.owner,
      role: "经办负责人",
      state: "completed",
      actedAt: record.createdAt,
      comment: "已提交审核申请，等待交付复核。",
    },
    {
      id: `${record.id}-review`,
      title: "交付复核审批",
      assignee: "交付负责人",
      role: "复核节点",
      state:
        record.status === "pending"
          ? "current"
          : record.status === "approved"
            ? "completed"
            : "rejected",
      actedAt: record.status === "pending" ? undefined : record.updatedAt,
      comment: record.status === "rejected" && record.note ? record.note : undefined,
    },
    {
      id: `${record.id}-archive`,
      title: "归档与结果回写",
      assignee: "财务接口人",
      role: "终审归档",
      state: record.status === "approved" ? "completed" : "pending",
      actedAt: record.status === "approved" ? record.updatedAt : undefined,
    },
  ];
}

/**
 * 可选业务扩展：向审核详情抽屉注入审批时间线与动作栏。
 * 基于纯展示型 @fde/ui/components/approval-block 实现，不包含真实审批流引擎。
 */
export function ReviewApprovalExtension({
  record,
  onUpdateStatus,
}: {
  record: Review;
  onUpdateStatus: (record: Review, status: ReviewStatus, comment?: string) => void;
}) {
  const [approvalMap, setApprovalMap] = useStoredValue(STORAGE_KEY, EMPTY_MAP, parseApprovalMap);
  const [feedback, setFeedback] = useState("");
  const steps = approvalMap[record.id] ?? buildDefaultSteps(record);

  const handleDecision = (decision: "approved" | "rejected", comment: string) => {
    const now = new Date().toISOString();
    const updatedSteps: ApprovalStep[] = [
      steps[0] ?? {
        id: `${record.id}-submit`,
        title: "提交审核申请",
        assignee: record.owner,
        role: "经办负责人",
        state: "completed",
        actedAt: record.createdAt,
      },
      {
        id: `${record.id}-review`,
        title: "交付复核审批",
        assignee: "当前审批人",
        role: "复核节点",
        state: decision === "approved" ? "completed" : "rejected",
        actedAt: now,
        comment: comment || (decision === "approved" ? "核对通过，进入下一步。" : "已退回待修改。"),
      },
      {
        id: `${record.id}-archive`,
        title: "归档与结果回写",
        assignee: "财务接口人",
        role: "终审归档",
        state: decision === "approved" ? "completed" : "pending",
        actedAt: decision === "approved" ? now : undefined,
      },
    ];
    try {
      setApprovalMap((previous) => ({ ...previous, [record.id]: updatedSteps }));
      onUpdateStatus(record, decision, comment || undefined);
      setFeedback(decision === "approved" ? "已记录审批通过。" : "已记录退回意见。");
    } catch {
      setFeedback("审批写入失败：浏览器本地存储不可用。");
    }
  };

  return (
    <DetailSection title="审批进度与操作">
      <ApprovalTimeline steps={steps} />
      <ApprovalActionBar
        status={record.status}
        commentId={`approval-comment-${record.id}`}
        onDecision={handleDecision}
      />
      {feedback && (
        <p role="status" className="text-xs text-muted-foreground">
          {feedback}
        </p>
      )}
    </DetailSection>
  );
}
