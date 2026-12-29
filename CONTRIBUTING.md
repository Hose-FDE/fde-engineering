# 参与开发

先按 README 安装固定版本环境，执行 `pnpm install --frozen-lockfile`。

1. 从 main 建立全小写分支（如 `feat/<topic>`、`fix/<topic>`、`docs/<topic>`、`infra/<topic>`）；`pnpm install` 会自动激活 `.githooks/`（若未生效可手动执行 `git config core.hooksPath .githooks`）。
2. 建议在做缺陷修复、新功能或较大优化前先创建 Issue，并在分支名或 PR 中关联 `Fixes #` / `Closes #`（小改动可免，不做强制校验）。
3. 优先组合 `@fde/ui`，业务状态留在 features。新增基础依赖说明现有组件无法覆盖的原因。
4. 本地执行 `pnpm format` 与 `pnpm verify`。交互变化执行 `pnpm test:e2e` 并附必要截图。
5. 提交与 PR 标题遵循 Conventional Commits 并使用**简体中文描述**（允许 `feat`、`fix`、`docs`、`style`、`refactor`、`perf`、`test`、`build`、`ci`、`chore`、`revert`、`infra`），由 `.githooks/commit-msg` 自动校验。
6. 多行说明先写入 `.drafts/*.md`，使用 `git commit -F` 与 `pnpm pr:create` 创建 PR，按模板填写「文档同步检查」等必填项。推荐一名非作者评审后 squash merge。

<!-- @example:start -->

完整流程见 [GitHub 协作与项目接入](docs/05-GitHub协作与项目接入.md)。不要在截图、Issue、日志中放入真实客户数据或凭据。
<!-- @example:end -->
