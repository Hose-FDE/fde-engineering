# GitHub 协作与项目接入

## 仓库与分支

默认以 GitHub 为主仓库，main 保持可构建，短分支通过 PR 合并。公司代码平台是否接入、是否镜像、哪个方向同步，由项目单独记录。不要默认双向同步，避免分支与权限冲突。

分支一律全小写（`feat/<topic>` / `fix/<topic>` / `docs/<topic>` / `infra/<topic>`）；提交与 PR 标题采用 Conventional Commits 并使用**简体中文描述**。本地 `.githooks/` 强制拦截直提/直推 `main`、大写分支名、超大文件（> 2 MiB）、Windows 非法文件名以及不合规的提交信息。推荐一名非作者评审，检查 CI、行为验证、依赖 / 许可变化、文档同步和公共影响后 squash merge。

## 已提供与管理员设置

仓库已提供 `.github/workflows/ci.yml`（对代码变更执行完整 `pnpm verify` 与 Chromium E2E）、`.github/workflows/ci-docs.yml`（对纯文档 / 协作规范改动执行轻量仓库与相对链接检查，免装依赖、不编译）和 `.github/workflows/security.yml`（全量 Git 历史密钥扫描、生产依赖审计）。外部 Action 固定到完整 commit SHA；密钥扫描输出脱敏，依赖审计阻断 high / critical 漏洞。并发新提交取消旧任务；工作流只请求 `contents: read`，不需要公司凭据。

依赖审计例外写在 `.github/dependency-audit-exceptions.json`，每条必须填写包名、公告 ID、理由和 `YYYY-MM-DD` 到期日；过期或已不再命中的例外会让检查失败，修复后应删除。默认不配置例外。`.gitleaks.toml` 仅排除一个已确认的前端 localStorage 键名误报，规则仍覆盖其他路径与凭据；canary 测试会验证命中能阻断且日志不含完整值。Dependabot 每月检查 GitHub Actions 引用更新。

创建 GitHub 远端后，管理员实际设置：

1. 明确仓库归属、可见性和软件许可。需要公开时先检查历史讨论稿中的内部信息。
2. main ruleset：PR 合并、至少一名评审、要求 `quality`、`secret-scan`、`dependency-audit` 检查通过、禁用 force push / 删除，按团队权限设置绕过角色。
3. 配置团队维护者 / CODEOWNERS；不填不存在的账号。
4. 按组织策略管理 Actions 权限；仓库内的依赖审计和密钥扫描由 `security.yml` 执行。
5. 首次 PR 实际跑通 CI，再把远端平台规则标记为生效。

**以上是管理员待操作项。提交工作流不会自动启用分支保护，也不表示已在 GitHub 成功运行。** 首版交付只在本地验证；远端执行与 Linux 环境需要首次 PR 验证。

## 新项目接入

可将此仓库作为起点：保留工具、共享包和规范，替换应用名、元数据与业务模块。发布到 GitHub 后可由维护者启用 Template repository；当前未创建远端，尚无模板按钮或脚手架命令。

在业务项目的 `docs/project-profile.md` 记录：

| 项目项     | 需落实的内容                                                   |
| ---------- | -------------------------------------------------------------- |
| 范围       | 客户目标、负责人、验收、规范版本与例外                         |
| 业务后端   | Next Route Handler / Go / 现有服务的分工；运行、构建与测试命令 |
| 数据       | 持久化、迁移、备份、回滚、样本脱敏                             |
| 身份与权限 | 登录、授权、租户边界、服务端审计                               |
| 环境配置   | env 示例、变量说明、秘密注入与最小权限                         |
| 接口       | schema、HTTP 状态、错误码、requestId、超时、重试和幂等         |
| 交付       | 部署目标、CI、验收证据、可观测性、应急负责人                   |
| 仓库       | GitHub 主仓库；公司仓库是否接入、地址、权限、同步策略          |

已有项目不强制搬迁或换栈；可先接入文档、格式 / Lint、CI，再评估组件替换。Go 项目保留自身 gofmt、静态检查和测试；确需 Go 模板时另做独立样板和验证。

## 版本与升级

当前整体基线 v0.1.0，UI 通过 workspace 使用，未发布包。具体项目记录采用的规范版本与来源 commit；更新通过 PR 评估差异，完成验证再升级。首版不自动覆盖业务项目、不自动发布依赖更新。

公共接口变化说明受影响的项目与迁移方式；破坏性变更记录 ADR 与 CHANGELOG。连续多个项目出现稳定复用后，再决定是否拆成发布包、组件 Registry 或插件。
