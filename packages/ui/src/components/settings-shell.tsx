"use client";

import type { ComponentType, ReactNode } from "react";
import { cn } from "@fde/ui/lib/utils";

export type SettingsShellItem = {
  id: string;
  label: string;
  href?: string;
  icon?: ComponentType<{ className?: string }>;
  badge?: ReactNode;
};

export type SettingsShellSection = {
  id: string;
  title?: string;
  items: readonly SettingsShellItem[];
};

export type SettingsShellLinkProps = {
  className: string;
  "aria-current"?: "page";
  onClick?: () => void;
  children: ReactNode;
};

type SettingsShellProps = {
  title?: string;
  navLabel?: string;
  sections: readonly SettingsShellSection[];
  activeId: string;
  onSelect?: (item: SettingsShellItem) => void;
  renderLink?: (item: SettingsShellItem, props: SettingsShellLinkProps) => ReactNode;
  className?: string;
  children: ReactNode;
};

function DefaultItemNode({
  item,
  props,
}: {
  item: SettingsShellItem;
  props: SettingsShellLinkProps;
}) {
  if (item.href) {
    return (
      <a href={item.href} {...props}>
        {props.children}
      </a>
    );
  }
  return (
    <button type="button" {...props}>
      {props.children}
    </button>
  );
}

/**
 * 双栏设置中心容器（方案 A 标准模板）：
 * 适用于系统设置项 ≥ 8–10 个的中后台项目。主侧栏仅保留单个「系统设置」入口，
 * 进入设置区后由本组件提供按语义分组的紧凑副栏导航（窄屏自动切换为横向滚动条）。
 */
export function SettingsShell({
  title,
  navLabel = "设置目录",
  sections,
  activeId,
  onSelect,
  renderLink,
  className,
  children,
}: SettingsShellProps) {
  const nonEmptySections = sections.filter((section) => section.items.length > 0);
  const flatItems = nonEmptySections.flatMap((section) => section.items);

  const renderItem = (item: SettingsShellItem, classNameValue: string) => {
    const isActive = item.id === activeId;
    const Icon = item.icon;
    const content = (
      <>
        {Icon && <Icon className="size-3.5 shrink-0" />}
        <span className="truncate">{item.label}</span>
        {item.badge && <span className="ml-auto shrink-0">{item.badge}</span>}
      </>
    );
    const linkProps: SettingsShellLinkProps = {
      className: classNameValue,
      ...(isActive ? { "aria-current": "page" as const } : {}),
      ...(onSelect ? { onClick: () => onSelect(item) } : {}),
      children: content,
    };

    if (renderLink) {
      return renderLink(item, linkProps);
    }
    return <DefaultItemNode item={item} props={linkProps} />;
  };

  return (
    <div
      data-slot="settings-shell"
      className={cn("flex min-w-0 flex-col gap-3 lg:flex-row lg:gap-5", className)}
    >
      {/* 窄屏横向快捷导航 */}
      <nav
        aria-label={navLabel}
        className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden"
        data-slot="settings-shell-mobile-nav"
      >
        {flatItems.map((item) => {
          const isActive = item.id === activeId;
          return (
            <div key={item.id} className="shrink-0">
              {renderItem(
                item,
                cn(
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs transition-colors",
                  isActive
                    ? "border-primary/30 bg-primary/10 font-medium text-primary"
                    : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                ),
              )}
            </div>
          );
        })}
      </nav>

      {/* 桌面端分组副栏（非 <aside>，保持页面地标唯一） */}
      <div className="hidden lg:block lg:w-44 lg:shrink-0 lg:border-r lg:pr-3">
        <nav
          aria-label={navLabel}
          className="sticky top-16 space-y-3"
          data-slot="settings-shell-nav"
        >
          {title && (
            <div className="px-2.5 text-xs font-semibold tracking-tight text-foreground">
              {title}
            </div>
          )}
          {nonEmptySections.map((section) => (
            <div key={section.id} className="space-y-1">
              {section.title && (
                <div className="px-2.5 text-[11px] font-medium text-muted-foreground">
                  {section.title}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive = item.id === activeId;
                  return (
                    <div key={item.id}>
                      {renderItem(
                        item,
                        cn(
                          "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors",
                          isActive
                            ? "bg-primary/10 font-medium text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        ),
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
