import type { ComponentType, ReactNode } from "react";
import type { Review, ReviewStatus } from "@/features/reviews/domain";

export const NAV_GROUPS = [
  { id: "business", title: "业务管理", order: 10 },
  { id: "settings", title: "系统设置", order: 20 },
] as const;

export type NavGroupId = (typeof NAV_GROUPS)[number]["id"];

export type SlotContextMap = {
  "header.actions": Record<string, never>;
  "sidebar.footer": Record<string, never>;
  "reviews.toolbar": {
    records: Review[];
    visibleRecords: Review[];
    onNotice: (message: string) => void;
  };
  "reviews.detail.sections": {
    record: Review;
    onUpdateStatus: (record: Review, status: ReviewStatus, noteAppend?: string) => void;
  };
};

export type SlotName = keyof SlotContextMap;

export type SlotMeta = {
  name: SlotName;
  label: string;
  description: string;
};

export const SLOT_CATALOG: readonly SlotMeta[] = [
  {
    name: "header.actions",
    label: "顶栏右侧动作区",
    description: "挂载外观与主题控制或全局快捷操作",
  },
  {
    name: "sidebar.footer",
    label: "侧栏底部区域",
    description: "挂载侧栏底部附加操作",
  },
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

export type NavSectionMeta = {
  id: string;
  title: string;
  order: number;
};

export type AppRouteDefinition = {
  id: string;
  path: string;
  title: string;
  groupId: NavGroupId;
  order: number;
  icon?: ComponentType<{ className?: string }>;
  /** 可选二级分组小标题：用于在侧栏或 SettingsShell 内按语义归类，避免平铺过长而不增加缩进层级。 */
  section?: NavSectionMeta;
};

export type SlotContribution<S extends SlotName = SlotName> = {
  id: string;
  slot: S;
  label: string;
  order: number;
  render: (context: SlotContextMap[S]) => ReactNode;
};

export type FeatureModuleDefinition = {
  id: string;
  name: string;
  version: string;
  description: string;
  kind: "core" | "extension";
  optional?: boolean;
  defaultEnabled?: boolean;
  skillPath?: string;
  routes?: readonly AppRouteDefinition[];
  slots?: readonly SlotContribution[];
};

export function defineFeatureModule(module: FeatureModuleDefinition): FeatureModuleDefinition {
  return module;
}

export function defineSlotContribution<S extends SlotName>(
  contribution: SlotContribution<S>,
): SlotContribution {
  return contribution as unknown as SlotContribution;
}
