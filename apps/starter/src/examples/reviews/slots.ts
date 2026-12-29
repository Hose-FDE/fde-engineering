import type { SlotMeta } from "@/core/extensions/types";
import type { Review, ReviewStatus } from "./domain";

declare module "@/core/extensions/types" {
  interface SlotContextMap {
    "reviews.toolbar": {
      records: Review[];
      visibleRecords: Review[];
      onNotice: (message: string) => void;
    };
    "reviews.detail.sections": {
      record: Review;
      onUpdateStatus: (record: Review, status: ReviewStatus, noteAppend?: string) => void;
    };
  }
}

export const REVIEW_SLOT_DEFINITIONS: readonly SlotMeta[] = [
  {
    name: "reviews.toolbar",
    label: "审核列表工具栏",
    description: "向审核工作台筛选区注入导出或批处理操作",
  },
  {
    name: "reviews.detail.sections",
    label: "审核详情扩展分区",
    description: "向审核详情抽屉下方注入审批进度或附件面板",
  },
] as const;
