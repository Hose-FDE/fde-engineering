"use client";

import { ListChecks } from "lucide-react";
import { defineFeatureModule, defineSlotContribution } from "@/core/extensions/types";
import { ReviewApprovalExtension } from "./approval-extension";
import { ReviewCommentsExtension } from "./comments-extension";
import { ReviewCsvExportButton } from "./export-extension";
import { REVIEW_SLOT_DEFINITIONS } from "./slots";

export const reviewsModule = defineFeatureModule({
  id: "feature-reviews",
  name: "审核工作台",
  version: "0.2.0",
  description: "审核记录查询、筛选、详情核对与编辑归档",
  kind: "core",
  slotDefinitions: REVIEW_SLOT_DEFINITIONS,
  routes: [
    {
      id: "reviews",
      path: "/reviews",
      title: "审核记录",
      groupId: "business",
      order: 10,
      icon: ListChecks,
    },
  ],
});

export const reviewApprovalExtension = defineFeatureModule({
  id: "ext-review-approval",
  name: "审核审批流区块",
  version: "0.1.0",
  description: "在详情抽屉中提供审批进度时间线与通过/退回操作",
  kind: "extension",
  optional: true,
  defaultEnabled: true,
  slots: [
    defineSlotContribution({
      id: "review-approval-panel",
      slot: "reviews.detail.sections",
      label: "审批进度与操作",
      order: 10,
      render: ({ record, onUpdateStatus }) => (
        <ReviewApprovalExtension record={record} onUpdateStatus={onUpdateStatus} />
      ),
    }),
  ],
});

export const reviewExportExtension = defineFeatureModule({
  id: "ext-review-export",
  name: "CSV 导出扩展",
  version: "0.1.0",
  description: "在列表工具栏提供当前筛选结果的 CSV 导出下载",
  kind: "extension",
  optional: true,
  defaultEnabled: true,
  slots: [
    defineSlotContribution({
      id: "review-csv-export",
      slot: "reviews.toolbar",
      label: "导出 CSV 按钮",
      order: 10,
      render: ({ visibleRecords, onNotice }) => (
        <ReviewCsvExportButton visibleRecords={visibleRecords} onNotice={onNotice} />
      ),
    }),
  ],
});

export const reviewCommentsExtension = defineFeatureModule({
  id: "ext-review-comments",
  name: "审核评论协作扩展",
  version: "0.1.0",
  description: "在审核详情抽屉下方提供记录级讨论评论与 @提及功能",
  kind: "extension",
  optional: true,
  defaultEnabled: true,
  slots: [
    defineSlotContribution({
      id: "review-comments-panel",
      slot: "reviews.detail.sections",
      label: "协作评论区",
      order: 20,
      render: ({ record }) => <ReviewCommentsExtension record={record} />,
    }),
  ],
});
