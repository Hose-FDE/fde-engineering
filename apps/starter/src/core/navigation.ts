const HOME_CANDIDATES: readonly string[] = [
  // @example:start
  "/reviews",
  // @example:end
  // 默认回退首页（剥离示例后进入组织架构设置）
  "/settings/org",
];

export const DEFAULT_HOME_PATH = HOME_CANDIDATES[0] ?? "/settings/org";
