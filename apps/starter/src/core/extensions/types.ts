import type { ComponentType, ReactNode } from "react";

export const NAV_GROUPS = [
  { id: "business", title: "业务管理", order: 10 },
  { id: "settings", title: "系统设置", order: 20 },
] as const;

export type NavGroupId = (typeof NAV_GROUPS)[number]["id"];

/**
 * 可通过 TypeScript module augmentation 在业务或示例模块中扩展的插槽上下文表。
 * 底座核心只声明通用外壳插槽，不反向依赖具体业务类型。
 */
export interface SlotContextMap {
  "header.actions": Record<string, never>;
  "sidebar.footer": Record<string, never>;
}

export type SlotName = keyof SlotContextMap;

export type SlotMeta = {
  name: string;
  label: string;
  description: string;
};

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
  slotDefinitions?: readonly SlotMeta[];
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
