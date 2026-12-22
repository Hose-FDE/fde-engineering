# AGENTS.md

> 本文件是**索引**，协作细则与技能说明存放在 `.agents/`；修改规则请直接更新原文件，避免多处维护产生分歧。

## 技术与架构基线

先读 [README](README.md) 与 [ADR / 规范文档](docs/03-首版决策与范围.md)、[工程与组件规范](docs/04-工程与组件规范.md)、[GitHub 协作与接入](docs/05-GitHub协作与项目接入.md)、[验收与演进](docs/06-首版验收与演进.md)。

- 默认采用 Next.js、React、TypeScript（strict，禁止显式 `any`）、Tailwind CSS、shadcn/ui 与 TanStack Table v8；已有项目按需渐进接入。
- 先检查 `packages/ui` 与现有特性模块，再新增组件；应用统一从 `@fde/ui` 引入基础控件。
- 共享 UI 不依赖 Next 路由、业务 API、租户或用户身份；通过 props 注入数据与动作。
- 业务放在 `apps/starter/src/features/<feature>`；App Router 页面保持薄层。
- 外部数据使用运行时 schema 校验，金额保存整数分，业务日期明确时区；页面覆盖加载、空、失败、无权限与正常状态，颜色不能是唯一提示。

## 协作与 GitHub 规范入口

- **跨平台、Git Hooks、Worktree 隔离与包管理**：[.agents/rules/collaboration.md](.agents/rules/collaboration.md)
- **文档同步要求**：[.agents/rules/documentation-sync.md](.agents/rules/documentation-sync.md)（每个 PR 必填「文档同步检查」）
- **GitHub CLI / PR 校验 / 人类合并门禁**：[.agents/skills/repo-gh/SKILL.md](.agents/skills/repo-gh/SKILL.md)
- **协作者身份对照**：[.mailmap](.mailmap)

## 关键铁律速查

- 禁止在 `main` 直接 commit 或 push；全小写分支 + Conventional Commits **简体中文描述**（允许 `infra:`）。
- 仅使用 `pnpm`（`preinstall` 守卫拦截 `npm` / `yarn`）；终端脚本输出统一英文 ASCII。
- 修改聚焦任务，不提交凭据、构建结果、客户真实数据或依赖目录；单文件 ≤ 2 MiB。
- 多行 Commit / PR / Issue 正文落盘 `.drafts/*.md`，使用 `git commit -F` / `pnpm pr:create`。
- 变更后运行适用检查，交付前运行 `pnpm verify`，交互变更运行 `pnpm test:e2e`。
- **人类授权门禁**：未收到明确指令时，不推送远端、不自行 `gh pr merge`、不打发版标签、不部署或发送消息。
