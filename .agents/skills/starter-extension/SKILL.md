---
name: starter-extension
description: 在 apps/starter 中新增业务模块、可选扩展插槽、页面容器与通用业务区块时的标准开发契约与验证指引。
---

# Starter 模块与扩展开发 Skill

当需要在 `apps/starter` 中新增业务页面、向现有页面注入扩展操作/面板，或基于 `@fde/ui` 组合新工作台时，遵循本指引。

## 1. 模块分层与注册入口

- 核心框架层：`apps/starter/src/core/`
  - 主题中心：`theme/theme-presets.ts`、`theme/theme-provider.tsx`
  - 品牌配置：`brand/brand-settings.ts`、`brand/brand-provider.tsx`
  - 用户档案：`user/user-profile.ts`、`user/user-provider.tsx`、`user/user-menu.tsx`
  - 扩展注册：`extensions/types.ts`、`extensions/registry.ts`、`extensions/extension-runtime.tsx`、`extensions/builtin-modules.ts`
- 业务模块：`apps/starter/src/features/<feature>/`
  - 路由页面薄层：`apps/starter/src/app/<route>/page.tsx`
  - 模块声明：`apps/starter/src/features/<feature>/module.tsx`

### 新增模块最小模板

```tsx
"use client";

import { FileText } from "lucide-react";
import { defineFeatureModule, defineSlotContribution } from "@/core/extensions/types";

export const exampleModule = defineFeatureModule({
  id: "feature-example",
  name: "示例模块",
  version: "0.1.0",
  description: "一句话说明模块能力与边界",
  kind: "core", // 可热插拔扩展使用 "extension" 并设置 optional: true
  routes: [
    {
      id: "example",
      path: "/example",
      title: "示例页面",
      groupId: "business", // "business" | "settings"
      section: { id: "example-group", title: "示例分组", order: 10 }, // 可选：侧栏分组小标题与面包屑三级路径
      order: 20,
      icon: FileText,
    },
  ],
  slots: [
    defineSlotContribution({
      id: "example-action",
      slot: "reviews.toolbar",
      label: "示例扩展动作",
      order: 20,
      render: ({ visibleRecords, onNotice }) => null,
    }),
  ],
});
```

在 `apps/starter/src/core/extensions/builtin-modules.ts` 的 `BUILTIN_MODULES` 数组中添加该模块即可自动生效（重复模块 `id` 或重复路由 `path` 会在初始化时直接抛错）。

## 2. 当前已声明的扩展插槽

| 插槽名                    | 上下文类型                              | 用途                         |
| ------------------------- | --------------------------------------- | ---------------------------- |
| `header.actions`          | `Record<string, never>`                 | 顶栏右侧角色、主题或快捷入口 |
| `sidebar.footer`          | `Record<string, never>`                 | 侧栏底部引导卡片与状态信息   |
| `reviews.toolbar`         | `{ records, visibleRecords, onNotice }` | 审核列表筛选区附加操作       |
| `reviews.detail.sections` | `{ record, onUpdateStatus }`            | 审核详情抽屉下方扩展分区     |

## 3. 页面原语与通用业务区块

- 顶层页面统一包裹 `<PageContainer>`（不要在 Tab 或抽屉内重复包裹），搭配 `<PageHeader>`。
- 详情抽屉、新建/编辑弹窗优先使用 `@fde/ui/lib/use-url-overlay`（`useUrlOverlay("detail")`），支持分享链接直达、刷新保留与浏览器后退关闭。
- 可编辑表单配合 `@fde/ui/lib/dirty-guard`（`isDirtySnapshot`）与 `@fde/ui/components/confirm-leave-dialog`（`useDirtyConfirm`、`ConfirmLeaveDialog`）防止误关丢失输入。
- 复用 `@fde/ui` 业务区块：`MetricGrid`、`DetailHighlightCard`、`DetailSection`、`DescriptionList`、`ApprovalTimeline`、`ApprovalActionBar`、`SettingsShell`。所有区块均为纯展示 + 回调契约，不依赖 Next 路由或业务接口。
- 导航分层优先采用「侧栏 `section` 分组小标题（方案 B）+ `SettingsShell` / `SettingsCenterShell` 双栏设置中心（方案 A）」，避免在 `w-56` 主侧栏内硬塞三级缩进折叠树（见 [ui-layout-density.md](../../rules/ui-layout-density.md)）。
- 样式统一使用语义令牌（`bg-card`、`bg-background`、`text-foreground`、`text-muted-foreground`、`bg-accent`、`text-accent-foreground`），禁止硬编码 `bg-white` 或仅适用于浅色模式的文本色。
- **生产文案约束**：遵守 [ui-production-copy.md](../../rules/ui-production-copy.md)，页面中禁止展示插槽 key、文件路径、架构自述、开源借鉴说明或全大写英文编号眉标。

## 4. 权限与安全红线

- 路由、按钮和插槽可通过 `access: { resource, action }` 或 `<AccessGate>` 控制前端可见性。
- 前端门禁仅改善体验；真实项目的认证、授权、数据范围隔离与审计必须在服务端强制执行。
- 导出 CSV 等文本生成必须防公式注入（参考 `apps/starter/src/examples/reviews/csv-export.ts`）。

## 5. 验证命令

```sh
pnpm format
pnpm verify
```

交互或插槽行为变更还需补充并执行 `tests/e2e/starter.spec.ts`：

```sh
PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e
```
