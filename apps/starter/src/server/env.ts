import { z } from "zod";
import { validateProductionEnv } from "../../../../deploy/validate-production-env.mjs";

const baseEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_RUNTIME_MODE: z.enum(["demo", "production"]).optional(),
  TZ: z.string().min(1).default("Asia/Shanghai"),
  APP_SESSION_SECRET: z.string().optional(),
  APP_CONFIG_ENCRYPTION_KEY: z.string().optional(),
  APP_COOKIE_SECURE: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  STORAGE_LOCAL_ROOT: z.string().min(1).default("./storage/uploads"),
  DATABASE_URL: z.string().optional(),
  PUBLIC_BASE_URL: z.string().optional(),
});

export type ServerEnv = z.infer<typeof baseEnvSchema>;

/**
 * 统一校验服务端环境变量；生产环境下强制要求强随机密钥（≥32 字符），禁止默认密钥静默回退。
 */
export function parseServerEnv(raw: Record<string, string | undefined>): ServerEnv {
  const parsed = baseEnvSchema.parse(raw);
  const runtimeMode =
    parsed.APP_RUNTIME_MODE ?? (parsed.NODE_ENV === "production" ? "production" : "demo");
  if (runtimeMode === "production") {
    validateProductionEnv(parsed);
  }
  return { ...parsed, APP_RUNTIME_MODE: runtimeMode };
}
