"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SettingsShell } from "@fde/ui/components/settings-shell";
import type { SettingsShellSection } from "@fde/ui/components/settings-shell";
import type { NavGroupId } from "@/core/extensions/types";
import { useExtensions } from "@/core/extensions/extension-runtime";

/**
 * 面向多设置项业务项目的双栏设置中心包装器：
 * 主侧栏仅保留单个「系统设置」入口，在 /settings/layout.tsx 中挂载本组件即可
 * 自动复用扩展注册表中的 section 分组与路由高亮。
 */
export function SettingsCenterShell({
  groupId = "settings",
  title = "系统设置",
  children,
}: {
  groupId?: NavGroupId;
  title?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { navigationTree } = useExtensions();
  const group = navigationTree.find((entry) => entry.id === groupId);

  const sections: SettingsShellSection[] = (group?.sections ?? []).map((section) => ({
    id: section.id,
    ...(section.title ? { title: section.title } : {}),
    items: section.items.map((item) => ({
      id: item.path,
      label: item.title,
      href: item.path,
      ...(item.icon ? { icon: item.icon } : {}),
    })),
  }));

  const activeId =
    sections
      .flatMap((section) => section.items)
      .filter((item) => pathname === item.id || pathname.startsWith(`${item.id}/`))
      .sort((a, b) => b.id.length - a.id.length)[0]?.id ?? pathname;

  return (
    <SettingsShell
      title={title}
      sections={sections}
      activeId={activeId}
      renderLink={(item, props) => (
        <Link href={item.href ?? "#"} {...props}>
          {props.children}
        </Link>
      )}
    >
      {children}
    </SettingsShell>
  );
}
