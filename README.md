# FDE Engineering

FDE 团队的工程规范、共享组件与可运行项目样板。首版已确定默认技术栈，以 GitHub 为协作基准；是否接入公司仓库，由具体项目决定。已有项目保留现状，按需渐进接入。

## 一键预览原型（GitHub Pages / 本地离线单文件）

- **在线一键访问（GitHub Pages）**：合入 `main` 后由 [pages.yml](.github/workflows/pages.yml) 自动构建并发布至 GitHub Pages（不再向仓库提交 1 MB 级构建产物），可直接访问 [https://hose-fde.github.io/fde-engineering/demo-preview.html](https://hose-fde.github.io/fde-engineering/demo-preview.html)（或根地址自动跳转），完整体验审核记录、待办中心、组织架构、品牌设置、审计日志、通知中心、API 密钥、扩展与主题、组件目录、个人设置与初始化向导全部前端交互。
- **本地离线生成**：克隆仓库并安装依赖后执行 `pnpm build:demo-html`，产物输出至本地已忽略的 `docs/demo-preview.html`，双击即可断网打开（也可传 `--out <path>` 指定输出路径）。

## 本地启动

环境：Node.js **26.13.1**、pnpm **12.23.0**（见 `.node-version` 和 `packageManager`）。安装相应版本后：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

浏览器访问 `http://127.0.0.1:3100`。默认进入审核记录页；侧栏采用一级/二级可展开收起菜单（左下角支持收起/展开侧栏），业务管理下包含审核记录（`/reviews`）与待办中心（`/todos`），系统设置下默认包含组织架构、品牌设置、审计日志、通知中心、扩展与主题、组件与状态及工程约定；顶栏右侧提供站内信消息通知铃铛与外观主题菜单；右上角头像菜单支持进入独立「个人设置」（`/me`）与退出登录。健康接口：`GET /api/health`。

所有客户、人员、记录均为合成演示数据。编辑、新建记录保存到当前浏览器的 localStorage，可用“重置数据”恢复初始数据。不同浏览器不会共享数据。首版没有真实登录、业务后端、公司系统连接或生产数据存储。

生产部署支持通过 `NEXT_PUBLIC_SEED_MODE=clean` 启用**纯净初始化模式**（未设置时默认 `demo` 以保留本地体验）：

- `clean` 模式下预置审核记录、组织成员（仅保留向导创建的管理员）、待办、审计日志、站内信与 API 密钥全部为空，并隐藏「重置数据」破坏性按钮。
- 首次访问未初始化实例时自动跳转 `/setup` 初始化向导，可配置租户名称、浏览器标签页名称、根部门、管理员账号与数据模式，并调用 `/api/health?mode=ready` 检测运行环境；在纯净模式完成初始化后向导自动锁定。
- **边界提示**：当前 `/setup` 与 `clean` 模式属于**前端原型态**，初始化状态与业务数据均保存在当前浏览器 `localStorage`（`adminPassword` 仅做表单校验、不落库）；换浏览器或清缓存会再次进入 `/setup`，正式生产使用前须接入服务端账号与数据库初始化接口。
- `.env.example`、`deploy/Dockerfile` 与 `deploy/docker-compose.prod.yml` 已默认设为 `NEXT_PUBLIC_SEED_MODE=clean`。

## 首版包含

- 默认前端：Next.js + React + TypeScript strict + Tailwind CSS。
- 共享 UI：14 个 shadcn/ui 基础控件及扩展控件（Switch、Alert、Progress、Tooltip、Popover、ToastProvider/useToast），PageContainer、PageHeader、SettingsShell、FilterBar、FilterPopover、ChoiceSelect、MultiSelect、Cascader、PasswordInput、DatePicker、DateRangePicker、TimePicker、StatusPill、DateTimeText、AsyncState、ConfirmDialog、ConfirmLeaveDialog、MetricGrid、DetailSection / DescriptionList、ApprovalTimeline / ApprovalActionBar、CommentThread、DataSelector、KanbanBoard、FileDropzone / AttachmentList、FilePreviewDialog、AuthShell、useUrlOverlay、useListUrlState 和升级版 TanStack Table v8 DataTable。
- 平台层与安全基线（`apps/starter/src/server/`）：Zod 环境变量校验（`env.ts`，生产配置在 Next.js 启动阶段校验）、AES-256-GCM 密文与脱敏工具（`crypto.ts`）、压缩包防炸弹与 SSRF 防护（`upload-security.ts`）、滑动窗口限流（`rate-limit.ts`）、统一 API 信封与 `apiFetch`、Auth/Session/`x-api-key` 契约及请求级身份、权限、租户、资源归属和同源写入守卫（`request-auth.ts`）、写入前脱敏的服务端审计事件与追加式存储端口（`audit-contract.ts`）、存储源与短时签名下载契约、`/api/health?mode=ready` 就绪探针与系统 API 密钥管理 `/settings/api-keys`。真实审计持久化与业务路由接入仍由具体项目完成。
- 审核样板与待办中心：审核记录支持列表 / 看板视图切换、搜索、状态、双月日期范围选择器与多条件筛选组合，URL 同步分页 / 排序 / 筛选，URL 驱动详情抽屉（`?detail=<id>`）与可热插拔的审批流区块、协作评论与 CSV 导出扩展；待办中心 `/todos` 提供待我审批 / 我发起的 / 已办结 / 抄送我的四视图、或签/会签/投票展示、撤回、委托代理与在途任务批量交接。
- 侧栏导航与设置中心标准：支持路由可选 `section` 分组小标题（方案 B，默认用于「系统设置」的「组织与品牌」「集成与安全」「平台与规范」分组，收起态菜单同步分组且面包屑自动呈现 3 段路径）及 `@fde/ui` 双栏 `SettingsShell` / `SettingsCenterShell` 设置中心模板（方案 A，在 `/components` 提供交互预览）。
- 系统设置与个人中心：组织架构（多级部门树、主部门/兼任、部门负责人、直属上级环路校验、职位管理与 CSV 预校验导入）、品牌设置（浅色/深色/折叠态 4 种 Logo 变体、租户名称、浏览器标签页图标与名称、全局水印）、审计日志（字段级变更 Diff、敏感字段自动脱敏与 CSV 导出）、通知中心（顶栏铃铛未读/已读站内信 + 渠道/模板/投递记录）及独立个人设置页 `/me`。
- 质量检查：仓库基础检查、Prettier、ESLint、类型、金额和筛选领域测试、生产构建、Playwright 交互测试。
- GitHub：CI（代码全量检查 + 纯文档轻量校验）、供应链安全工作流（Action SHA 固定、生产依赖审计与脱敏密钥扫描）、PR 模板（含文档同步检查）、Issue 模板、`.githooks/` 本地守卫、`.agents/` 协作规则与 `pnpm pr:check` / `pr:create`。远端规则需仓库管理员实际配置。

## 目录

```text
apps/starter/                  # 可运行 Next.js 样板
  src/app/                     # 路由与页面薄层（含 /extensions、/settings/*）
  src/components/              # 应用布局（一级/二级可收起侧栏与设置中心外壳）
  src/core/                    # 主题预设、品牌配置、用户档案会话、默认首页与模块/插槽注册内核
  src/server/                  # 环境变量校验、密文、上传/SSRF 安全、限流、API 信封与 Auth/Storage 契约
  src/features/settings/       # 组织架构、品牌、审计、通知与 API 密钥设置
  src/features/extensions/     # 扩展与主题控制台
  src/examples/                # 可一键剥离的演示模块（reviews / todos / 组件目录 / 工程约定）
packages/ui/                   # 独立于业务和 Next 的共享 UI 与通用业务区块
configs/typescript/            # 严格类型配置
deploy/                        # 多阶段非 root Dockerfile、Compose 与启动脚本模板
scripts/                       # 仓库检查与双模式 Prisma 执行模板（scripts/db/prisma.mjs）
tests/e2e/                     # 浏览器验收
.github/                       # GitHub 工作流与协作模板
docs/                          # 决策、规范、调研与接入说明
public/branding/               # 合思横版 Logo 与方形裁切（位于 apps/starter/public/）
```

使用 `@fde/ui/components/button` 等子路径引入。共享层不读取业务接口和身份；项目通过 props 注入。基础源码归仓库维护，首版使用 workspace 依赖，尚未发布 npm 包或 Registry。

## 检查与构建

```sh
pnpm format        # 修改后格式化
pnpm verify        # 仓库、格式、Lint、类型、领域测试、生产构建

# 首次安装浏览器；Linux CI 用 --with-deps 安装系统依赖
PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/ms-playwright" pnpm test:e2e:install
PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/ms-playwright" pnpm test:e2e
```

本机已安装 Chrome 时可用 `PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e`，无需另外下载浏览器。CI 使用 Playwright 配套 Chromium。

E2E 会启动 `pnpm start`，须先构建；3100 端口应空闲。截图和失败报告保存在被忽略的 `test-results/`、`playwright-report/`。`pnpm start` 使用最近一次生产构建。

单独检查：`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm check:repo`、`pnpm check:scaffold`。CI 使用锁文件安装并执行完整检查。第三方组件的许可证和来源记录见 `packages/ui/THIRD_PARTY_LICENSES.md` 与 `registry-sources.json`。

## 阅读顺序

1. [已确认决策 / ADR](docs/03-首版决策与范围.md)
2. [工程与组件规范](docs/04-工程与组件规范.md)
3. [GitHub 协作与项目接入](docs/05-GitHub协作与项目接入.md)
4. [首版验收与演进](docs/06-首版验收与演进.md)
5. [页面、扩展与主题架构决策（ADR-002）](docs/07-页面扩展与主题架构决策.md)
6. [平台底座与安全基线决策（ADR-003）](docs/08-平台底座与安全基线决策.md)
7. [参与开发](CONTRIBUTING.md) 与 [AI / 人工协作约定](AGENTS.md)

历史依据：[项目盘点](docs/01-项目盘点与讨论稿.md)、[组件与开源项目调研](docs/02-组件体系与开源项目借鉴调研.md)。其中“待确认”和 GitHub / GitLab 并重的内容属于早期讨论，当前决定以 ADR 为准。

## 新项目怎么用

推荐使用一键派生命令生成纯净新项目（自动剥离 `src/examples/` 示例模块、替换包前缀与显示标题，默认不覆盖已有目录）：

```sh
pnpm scaffold ../my-app --name my-app --title "我的业务系统" --git
```

- `--name`：纯小写英文标识（用于包前缀 `@<name>/*`、Docker 服务名与存储键前缀）。
- `--title`：仅用于界面显示（README 标题、默认租户名称与浏览器标签页标题）。
- `--dry-run`：仅预览将复制的文件数量，不落盘写入。

首次交付前按生成的 `docs/project-profile.md` 补齐鉴权、后端权限、接口、配置、审计和部署。需要 Go 服务时，单独记录服务边界与适用检查，不强行重写已有后端。

公司仓库地址、账号权限与同步方式由具体项目记录；公共规范不默认启用双向同步。当前交付为本地项目，尚未创建远端仓库或发布软件包。项目自身的开源 / 内部分发许可在发布前确定，上游 MIT 声明已单独保留。

## 品牌资源

`apps/starter/public/branding/hecai-logo-horizontal.jpg` 保留用户提供的 800 × 461 原图；`apps/starter/public/branding/hecai-logo-square.jpg` 是左侧图形的 232 × 232 裁切版，供侧栏图标等方形位置使用。页面引用时使用 `/branding/hecai-logo-horizontal.jpg` 或 `/branding/hecai-logo-square.jpg`。若公开发布仓库，先按公司品牌规范确认 Logo 的展示与分发方式。
