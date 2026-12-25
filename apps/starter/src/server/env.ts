import { z } from "zod";

const baseEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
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
  if (parsed.NODE_ENV === "production") {
    if (!parsed.APP_SESSION_SECRET || parsed.APP_SESSION_SECRET.length < 32) {
      throw new Error("APP_SESSION_SECRET must be at least 32 characters in production");
    }
    if (!parsed.APP_CONFIG_ENCRYPTION_KEY || parsed.APP_CONFIG_ENCRYPTION_KEY.length < 32) {
      throw new Error("APP_CONFIG_ENCRYPTION_KEY must be at least 32 characters in production");
    }
  }
  return parsed;
}
