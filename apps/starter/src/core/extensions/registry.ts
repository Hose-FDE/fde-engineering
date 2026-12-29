import type {
  AppRouteDefinition,
  FeatureModuleDefinition,
  NavGroupId,
  SlotContribution,
  SlotMeta,
  SlotName,
} from "./types";

const CORE_SLOT_CATALOG: readonly SlotMeta[] = [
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
];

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

export type NavigationSection = {
  id: string;
  title: string | null;
  order: number;
  items: (AppRouteDefinition & { moduleId: string })[];
};

export type NavigationGroup = {
  id: NavGroupId;
  title: string;
  items: (AppRouteDefinition & { moduleId: string })[];
  sections: NavigationSection[];
};

export type ResolvedRouteInfo = AppRouteDefinition & {
  moduleId: string;
  groupTitle: string;
  sectionTitle?: string;
};

const DEFAULT_SECTION_ID = "__default";

function groupRoutesIntoSections(
  routes: (AppRouteDefinition & { moduleId: string })[],
): NavigationSection[] {
  const bucket = new Map<string, NavigationSection>();
  for (const route of routes) {
    const id = route.section?.id ?? DEFAULT_SECTION_ID;
    const title = route.section?.title ?? null;
    const order = route.section?.order ?? Number.NEGATIVE_INFINITY;
    const existing = bucket.get(id);
    if (existing) {
      existing.items.push(route);
      if (order < existing.order) existing.order = order;
    } else {
      bucket.set(id, { id, title, order, items: [route] });
    }
  }
  return [...bucket.values()]
    .map((section) => ({
      ...section,
      items: section.items.sort((a, b) => a.order - b.order),
    }))
    .sort((a, b) => a.order - b.order);
}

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
  const slotCatalogMap = new Map<string, SlotMeta>();
  for (const meta of CORE_SLOT_CATALOG) {
    slotCatalogMap.set(meta.name, meta);
  }
  for (const mod of modules) {
    for (const meta of mod.slotDefinitions ?? []) {
      if (!slotCatalogMap.has(meta.name)) {
        slotCatalogMap.set(meta.name, meta);
      }
    }
  }
  const slotCatalog = [...slotCatalogMap.values()];

  return {
    getModules(): readonly FeatureModuleDefinition[] {
      return modules;
    },

    getSlotCatalog(): readonly SlotMeta[] {
      return slotCatalog;
    },

    getRoutes(): readonly (AppRouteDefinition & { moduleId: string })[] {
      return allRoutes;
    },

    getNavigationTree(options: { enabledModuleIds: ReadonlySet<string> }): NavigationGroup[] {
      return ORDERED_GROUPS.map((group) => {
        const groupRoutes = allRoutes
          .filter((route) => route.groupId === group.id)
          .filter((route) => options.enabledModuleIds.has(route.moduleId));
        const sections = groupRoutesIntoSections(groupRoutes);
        const items = sections.flatMap((section) => section.items);
        return { id: group.id, title: group.title, items, sections };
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
      return {
        ...matched,
        groupTitle: groupTitleMap.get(matched.groupId) ?? "工作空间",
        ...(matched.section?.title ? { sectionTitle: matched.section.title } : {}),
      };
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
