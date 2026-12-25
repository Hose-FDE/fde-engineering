import type {
  AppRouteDefinition,
  FeatureModuleDefinition,
  NavGroupId,
  SlotContribution,
  SlotName,
} from "./types";

const ORDERED_GROUPS: readonly { id: NavGroupId; title: string; order: number }[] = [
  { id: "business", title: "业务管理", order: 10 },
  { id: "settings", title: "系统设置", order: 20 },
];

export const DISABLED_EXTENSIONS_STORAGE_KEY = "fde.demo.disabled-extensions.v1";

export function parseDisabledExtensionIds(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch {
    return [];
  }
}

export function isModuleEnabled(
  module: Pick<FeatureModuleDefinition, "id" | "optional">,
  disabledIds: ReadonlySet<string>,
): boolean {
  if (!module.optional) return true;
  return !disabledIds.has(module.id);
}

export function getDefaultDisabledIds(modules: readonly FeatureModuleDefinition[]): string[] {
  return modules
    .filter((module) => module.optional && module.defaultEnabled === false)
    .map((module) => module.id);
}

export type RegisteredSlotItem = SlotContribution & {
  moduleId: string;
  moduleName: string;
};

export type NavigationGroup = {
  id: NavGroupId;
  title: string;
  items: (AppRouteDefinition & { moduleId: string })[];
};

export type ResolvedRouteInfo = AppRouteDefinition & {
  moduleId: string;
  groupTitle: string;
};

/**
 * 轻量模块与扩展插槽注册中心（纯逻辑，无 React/Next 依赖）。
 * 构建时校验模块 ID 与路由 path 唯一性，避免不同扩展静默覆盖。
 */
export function createExtensionRegistry(modules: readonly FeatureModuleDefinition[]) {
  const seenModuleIds = new Set<string>();
  const seenRoutePaths = new Set<string>();
  const allRoutes: (AppRouteDefinition & { moduleId: string })[] = [];

  for (const mod of modules) {
    if (seenModuleIds.has(mod.id)) {
      throw new Error(`Duplicate module id registered: ${mod.id}`);
    }
    seenModuleIds.add(mod.id);
    for (const route of mod.routes ?? []) {
      if (seenRoutePaths.has(route.path)) {
        throw new Error(`Duplicate route path registered: ${route.path} (module: ${mod.id})`);
      }
      seenRoutePaths.add(route.path);
      allRoutes.push({ ...route, moduleId: mod.id });
    }
  }

  const groupTitleMap = new Map(ORDERED_GROUPS.map((group) => [group.id, group.title]));

  return {
    getModules(): readonly FeatureModuleDefinition[] {
      return modules;
    },

    getRoutes(): readonly (AppRouteDefinition & { moduleId: string })[] {
      return allRoutes;
    },

    getNavigationTree(options: { enabledModuleIds: ReadonlySet<string> }): NavigationGroup[] {
      return ORDERED_GROUPS.map((group) => {
        const items = allRoutes
          .filter((route) => route.groupId === group.id)
          .filter((route) => options.enabledModuleIds.has(route.moduleId))
          .sort((a, b) => a.order - b.order);
        return { id: group.id, title: group.title, items };
      }).filter((group) => group.items.length > 0);
    },

    resolveRoute(pathname: string): ResolvedRouteInfo | undefined {
      const exact = allRoutes.find((route) => route.path === pathname);
      const matched =
        exact ??
        allRoutes
          .filter((route) => route.path !== "/" && pathname.startsWith(`${route.path}/`))
          .sort((a, b) => b.path.length - a.path.length)[0];
      if (!matched) return undefined;
      return { ...matched, groupTitle: groupTitleMap.get(matched.groupId) ?? "工作空间" };
    },

    getSlotItems(
      slotName: SlotName,
      options: { enabledModuleIds: ReadonlySet<string> },
    ): RegisteredSlotItem[] {
      const items: RegisteredSlotItem[] = [];
      for (const mod of modules) {
        if (!options.enabledModuleIds.has(mod.id)) continue;
        for (const contribution of mod.slots ?? []) {
          if (contribution.slot !== slotName) continue;
          items.push({ ...contribution, moduleId: mod.id, moduleName: mod.name });
        }
      }
      return items.sort((a, b) => a.order - b.order);
    },
  };
}
