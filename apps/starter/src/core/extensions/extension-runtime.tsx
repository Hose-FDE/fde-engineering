"use client";

import { Fragment, createContext, useCallback, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import {
  DISABLED_EXTENSIONS_STORAGE_KEY,
  createExtensionRegistry,
  getDefaultDisabledIds,
  isModuleEnabled,
  parseDisabledExtensionIds,
} from "./registry";
import type { NavigationGroup, RegisteredSlotItem } from "./registry";
import type { FeatureModuleDefinition, SlotContextMap, SlotMeta, SlotName } from "./types";

type ResolvedNavTitle = {
  groupTitle: string;
  sectionTitle?: string;
  title: string;
};

type ExtensionContextValue = {
  modules: readonly FeatureModuleDefinition[];
  enabledModuleIds: ReadonlySet<string>;
  isEnabled: (moduleId: string) => boolean;
  setModuleEnabled: (moduleId: string, enabled: boolean) => void;
  resetExtensions: () => void;
  navigationTree: NavigationGroup[];
  slotCatalog: readonly SlotMeta[];
  resolveRouteMeta: (pathname: string) => ResolvedNavTitle;
  getSlotItems: (slotName: SlotName) => RegisteredSlotItem[];
};

const ExtensionContext = createContext<ExtensionContextValue | null>(null);

export function ExtensionProvider({
  modules,
  children,
}: {
  modules: readonly FeatureModuleDefinition[];
  children: ReactNode;
}) {
  const registry = useMemo(() => createExtensionRegistry(modules), [modules]);
  const slotCatalog = useMemo(() => registry.getSlotCatalog(), [registry]);
  const defaultDisabled = useMemo(() => getDefaultDisabledIds(modules), [modules]);
  const [disabledIds, setDisabledIds] = useStoredValue<string[]>(
    DISABLED_EXTENSIONS_STORAGE_KEY,
    defaultDisabled,
    parseDisabledExtensionIds,
  );

  const disabledSet = useMemo(() => new Set(disabledIds), [disabledIds]);

  const enabledModuleIds = useMemo(() => {
    const next = new Set<string>();
    for (const mod of modules) {
      if (isModuleEnabled(mod, disabledSet)) next.add(mod.id);
    }
    return next;
  }, [modules, disabledSet]);

  const isEnabled = useCallback(
    (moduleId: string) => enabledModuleIds.has(moduleId),
    [enabledModuleIds],
  );

  const setModuleEnabled = useCallback(
    (moduleId: string, enabled: boolean) => {
      const target = modules.find((mod) => mod.id === moduleId);
      if (!target?.optional) return;
      setDisabledIds((previous) => {
        const next = new Set(previous);
        if (enabled) next.delete(moduleId);
        else next.add(moduleId);
        return [...next];
      });
    },
    [modules, setDisabledIds],
  );

  const resetExtensions = useCallback(
    () => setDisabledIds(defaultDisabled),
    [defaultDisabled, setDisabledIds],
  );

  const navigationTree = useMemo(
    () => registry.getNavigationTree({ enabledModuleIds }),
    [registry, enabledModuleIds],
  );

  const resolveRouteMeta = useCallback(
    (pathname: string): ResolvedNavTitle => {
      const matched = registry.resolveRoute(pathname);
      if (!matched) return { groupTitle: "工作空间", title: "工作台" };
      return {
        groupTitle: matched.groupTitle,
        ...(matched.sectionTitle ? { sectionTitle: matched.sectionTitle } : {}),
        title: matched.title,
      };
    },
    [registry],
  );

  const getSlotItems = useCallback(
    (slotName: SlotName) => registry.getSlotItems(slotName, { enabledModuleIds }),
    [registry, enabledModuleIds],
  );

  return (
    <ExtensionContext.Provider
      value={{
        modules,
        enabledModuleIds,
        isEnabled,
        setModuleEnabled,
        resetExtensions,
        navigationTree,
        slotCatalog,
        resolveRouteMeta,
        getSlotItems,
      }}
    >
      {children}
    </ExtensionContext.Provider>
  );
}

export function useExtensions(): ExtensionContextValue {
  const context = useContext(ExtensionContext);
  if (!context) {
    throw new Error("useExtensions 必须在 ExtensionProvider 内部使用。");
  }
  return context;
}

/**
 * 扩展插槽渲染器：按模块启用状态与 order 动态挂载扩展项。
 */
export function ExtensionSlot<S extends SlotName>({
  name,
  context,
}: {
  name: S;
  context: SlotContextMap[S];
}) {
  const { getSlotItems } = useExtensions();
  const items = getSlotItems(name);
  if (items.length === 0) return null;
  return (
    <>
      {items.map((item) => (
        <Fragment key={`${item.moduleId}:${item.id}`}>
          {(item.render as (ctx: SlotContextMap[S]) => ReactNode)(context)}
        </Fragment>
      ))}
    </>
  );
}
