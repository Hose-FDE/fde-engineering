---
name: repo-gh
description: 本仓库专用的 GitHub CLI 与 Git 操作规范。强调 Markdown 文件先行（.drafts/*.md）、pr:check/pr:create 校验与人类授权门禁。
---

# repo-gh GitHub 操作规范

适用于在本仓库执行 Git / GitHub CLI 操作的开发者与 AI Agent。

## 1. Markdown 文件先行（Markdown-First）

涉及多行文本的 Commit / PR / Issue 正文，**禁止**在命令行直接拼接长字符串，一律先落盘至 `.drafts/` 目录（已由 `.gitignore` 忽略，仅保留 `.gitkeep`）：

- Commit 说明：`.drafts/commit-msg.md` → `git commit -F .drafts/commit-msg.md`
- PR 正文：`.drafts/pr-body.md` → `pnpm pr:create --title "type: 中文标题" --body-file .drafts/pr-body.md`
- Issue 草稿：`.drafts/issue-<name>.md` → `gh issue create --title "中文标题" --body-file .drafts/issue-<name>.md`

## 2. PR 校验与创建（唯一推荐入口）

```sh
# 预检（不创建 PR）：
pnpm pr:check --title "infra: 引入协作规范与文档校验" --body-file .drafts/pr-body.md

# 校验并创建 PR：
pnpm pr:create --title "infra: 引入协作规范与文档校验" --body-file .drafts/pr-body.md
```

`scripts/pr-tool.mjs` 会自动校验 Conventional Commits 简体中文标题、必需模板章节及「文档同步检查」填写情况，并归一化 CRLF 换行符。

> 建议：做缺陷修复、新功能或较大优化前，先创建 GitHub Issue 并在 PR 的 `## 关联 Issue` 中填写 `Fixes #<编号>` / `Refs #<编号>`（小改动可免，不做强制校验）。

## 3. 人类授权门禁（铁律）

- Agent 职责止于 **PR 创建、CI 跟踪与结构化汇报**。
- **严禁 Agent 自行执行 `gh pr merge`、推送 `main` 或打发版标签**；必须在人类负责人明确确认（如“同意合并”、“可以发版”）后方可执行。
- 合并前确认所有 CI 检查通过，默认采用 squash merge 并清理分支。

## 4. 脚本化查询与协作者映射

- 脚本化调用 `gh` 时优先使用 `--json <fields> --jq '<expr>'`，不要解析面向人类的表格输出。
- 协作者真名与 GitHub 账号的对应关系记录在根目录 `.mailmap`；按姓名检索或委派前先查阅。

## 5. 版本收敛与发版标签

- 规划发版前先执行 `gh pr list --json number,title,headRefName,state` 盘点待合并 PR，避免碎片化发版。
- 获得人类明确发版许可后，在已同步的 `main` 上打带注释的 `vX.Y.Z` 标签并推送：
  `git tag -a vX.Y.Z -m "FDE Engineering vX.Y.Z：<一句话说明>"`
