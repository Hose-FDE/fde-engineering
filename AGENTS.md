# FDE 工程协作约定

适用于人和 AI 协作者。先读 README 与 docs/03–06，再遵循当前任务的明确要求。

- 默认采用 Next.js、React、TypeScript、Tailwind、shadcn/ui 与 TanStack Table v8；已有项目按需渐进接入。
- 协作以 GitHub 为基准；公司仓库接入由具体项目决定，不默认配置双端同步。
- 先检查 `packages/ui` 与现有特性模块，再新增组件。应用统一从 `@fde/ui` 引入基础控件。
- 共享 UI 不依赖 Next 路由、业务 API、租户或用户身份；通过 props 注入数据与动作。
- 业务放在 `apps/starter/src/features/<feature>`；App Router 页面保持薄层。
- TypeScript strict；禁止显式 any。外部数据用运行时 schema 校验，金额保存整数分，业务日期明确时区。
- 让页面覆盖加载、空、失败、无权限与正常状态，提供标签与键盘操作；颜色不能是唯一提示。
- 修改应聚焦任务；不要覆盖用户已有改动，不提交凭据、构建结果、客户真实数据或依赖目录。
- 变更后执行适用检查；完成交付前运行 `pnpm verify`，交互变更运行 `pnpm test:e2e`。仅为有意义的行为添加测试。
- 公共组件变化、依赖升级或规范例外在 PR 中说明理由、影响与迁移；确定的架构选择写入 ADR。
- 未收到明确指令时，不推送远端、发布包、部署或发送消息；正常本地实现和检查可持续推进。
