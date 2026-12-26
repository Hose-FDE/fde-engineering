import { z } from "zod";

export const seedModeSchema = z.enum(["clean", "demo"]);
export type SeedMode = z.infer<typeof seedModeSchema>;

export const SETUP_STATE_STORAGE_KEY = "fde.app.setup.v1";

/**
 * 解析应用初始化模式：
 * - "clean"：生产默认推荐，所有业务与运行记录全空，首次访问自动引导 /setup；
 * - "demo"：本地样板/验收模式，预置合成数据且无需进入初始化向导。
 */
export function resolveSeedMode(raw?: string): SeedMode {
  return raw?.trim().toLowerCase() === "clean" ? "clean" : "demo";
}

export function pickSeed<T>(mode: SeedMode, demoValue: T, cleanValue: T): T {
  return mode === "demo" ? demoValue : cleanValue;
}

export const setupStateSchema = z.object({
  initialized: z.boolean(),
  mode: seedModeSchema,
  initializedAt: z.string(),
  rootDeptName: z.string().optional(),
});

export type SetupState = z.infer<typeof setupStateSchema>;

export function createDefaultSetupState(mode: SeedMode): SetupState {
  return {
    initialized: mode === "demo",
    mode,
    initializedAt: "",
  };
}

export function parseSetupState(raw: string, fallbackMode: SeedMode = "demo"): SetupState {
  try {
    const parsed = setupStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : createDefaultSetupState(fallbackMode);
  } catch {
    return createDefaultSetupState(fallbackMode);
  }
}

export const setupInputSchema = z.object({
  tenantName: z.string().trim().min(2, "租户名称至少 2 个字").max(40, "租户名称最多 40 个字"),
  tabTitle: z.string().trim().min(2, "标签页名称至少 2 个字").max(40, "标签页名称最多 40 个字"),
  rootDeptName: z.string().trim().min(2, "根部门名称至少 2 个字").max(40, "根部门名称最多 40 个字"),
  adminName: z.string().trim().min(2, "管理员姓名至少 2 个字").max(30, "管理员姓名最多 30 个字"),
  adminEmail: z.string().trim().email("请输入有效的管理员邮箱").max(80, "邮箱最多 80 个字"),
  adminPassword: z.string().min(8, "管理员密码至少 8 位").max(64, "管理员密码最多 64 位"),
  dataProfile: seedModeSchema,
});

export type SetupInput = z.infer<typeof setupInputSchema>;
