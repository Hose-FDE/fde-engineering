# 跨平台与 Git 协作规范

适用于在本仓库协作的所有开发者与 AI Agent。

## 1. Git Hooks 与分支保护

- 首次安装依赖时，`prepare` 脚本会自动执行 `git config core.hooksPath .githooks` 激活本地钩子；若受限环境未能自动写入，请手动执行一次该命令。
- 禁止在 `main` / `master` 直接 commit 或 push；所有变更必须走**全小写特性分支**（`feat/*`、`fix/*`、`docs/*`、`refactor/*`、`test/*`、`chore/*`、`ci/*`、`infra/*`）并通过 Pull Request 合入。
- 分支名禁止大写字母（Windows/macOS 大小写不敏感，Linux/GitHub 区分大小写）。

## 2. Commit 与 PR 语言规范

- 所有 Commit 标题、PR 标题、PR 正文、Issue 与技术讨论统一使用**简体中文**。
- Commit 与 PR 标题必须遵循 Conventional Commits，允许类型：
  `feat`、`fix`、`docs`、`style`、`refactor`、`perf`、`test`、`build`、`ci`、`chore`、`revert`、`infra`。
- **`infra:`** 专用于构建工具、CI、Git Hooks、工程脚手架等基础设施变更。
- 描述部分必须包含简体中文字符（`.githooks/commit-msg` 与 `pnpm pr:check` 自动拦截）。
- 终端脚本与 Git Hooks 的标准输出/报错统一使用**英文 ASCII**，避免 Windows 代码页乱码；代码注释与文档继续使用简体中文。

## 3. 跨平台文件与包管理约束

- 统一 `LF` 换行符（见 `.gitattributes`）；Windows 开发者建议开启：
  `git config --global core.longpaths true`、`git config core.autocrlf false`。
- 本仓库**禁止提交符号链接（symlink）**（由 `scripts/check-repository.mjs` 校验）；跨工具入口文件（如 `CLAUDE.md`）请使用普通文本引用而非软链接。
- 单文件体积上限 **2 MiB**（由 `.githooks/pre-commit` 与 `scripts/check-repository.mjs` 双重校验）。
- 禁止 Windows 非法字符（`: * ? " < > |`）与保留设备名（`CON`、`PRN`、`AUX`、`NUL`、`COM1-9`、`LPT1-9`）。
- 根目录非隐藏目录名必须全小写（`[a-z0-9-]+`）。
- **仅允许使用 `pnpm`**（`preinstall` 守卫直接拦截 `npm install` / `yarn install`）；禁止 `npx pnpm`。

## 4. Issue 关联约定（推荐，不强制拦截）

- 缺陷修复（`fix:`）、新功能（`feat:`）或较大优化，建议在新建分支前先创建 GitHub Issue 明确背景与验收范围，并在 PR 中使用 `Fixes #<编号>`、`Closes #<编号>` 或 `Refs #<编号>` 关联。
- 分支名推荐携带 Issue 编号方便溯源（例如 `fix/42-table-resize-min`）。
- 小范围文档、格式、依赖维护或紧急修复可按需跳过；本地 Hooks 与 `pnpm pr:check` 均**不对 Issue 关联做强制拦截**。

## 5. 主工作区保护与 Git Worktree 隔离

- 当主工作区存在未提交改动或正处于某个特性分支时，突发紧急修复或独立审查**禁止**就地 `checkout` 污染主工作区。
- 必须使用独立 Git Worktree 基于 `origin/main` 作业：
  `git worktree add -b fix/<hotfix-name> ../<repo>-wt-<name> origin/main`
- 完成后通过 `git worktree remove` 清理临时目录。
