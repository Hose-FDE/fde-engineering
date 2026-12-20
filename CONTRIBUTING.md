# 参与开发

先按 README 安装固定版本环境，执行 `pnpm install --frozen-lockfile`。

1. 从 main 建立 `feat/<topic>`、`fix/<topic>` 或 `docs/<topic>` 分支。
2. 涉及需求或公共接口，先在 Issue / PR 写明目标与验收；小修改可直接 PR。
3. 优先组合 `@fde/ui`，业务状态留在 features。新增基础依赖说明现有组件无法覆盖的原因。
4. 本地执行 `pnpm format` 与 `pnpm verify`。交互变化执行 `pnpm test:e2e` 并附必要截图。
5. 用 `feat:`、`fix:`、`docs:`、`refactor:`、`test:`、`chore:` 说明提交目的。PR 标题也采用此格式；首版靠评审约定执行。
6. 按 PR 模板描述最终行为、验证、影响与例外。推荐一名非作者评审后 squash merge。

完整流程见 [GitHub 协作与项目接入](docs/05-GitHub协作与项目接入.md)。不要在截图、Issue、日志中放入真实客户数据或凭据。
