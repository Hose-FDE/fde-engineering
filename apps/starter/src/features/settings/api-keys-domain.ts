import { z } from "zod";

export const apiKeyScopeSchema = z.enum(["read", "read_write"]);
export type ApiKeyScope = z.infer<typeof apiKeyScopeSchema>;

export const SYSTEM_API_KEYS_STORAGE_KEY = "fde.system.api-keys.v1";

export const systemApiKeySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "名称至少 2 个字").max(50, "名称最多 50 个字"),
  prefix: z.string().min(4),
  scope: apiKeyScopeSchema,
  description: z.string().max(120).default(""),
  enabled: z.boolean(),
  revoked: z.boolean(),
  createdAt: z.iso.datetime(),
  expiresAt: z.string().default(""),
  lastUsedAt: z.string().default(""),
});

export type SystemApiKey = z.infer<typeof systemApiKeySchema>;

export const initialSystemApiKeys: SystemApiKey[] = [
  {
    id: "SK-202601",
    name: "BI 报表定时同步",
    prefix: "sys_9a4c8e21",
    scope: "read",
    description: "每晚拉取审核与待办汇总统计",
    enabled: true,
    revoked: false,
    createdAt: "2026-12-01T02:00:00Z",
    expiresAt: "2027-12-01",
    lastUsedAt: "2026-12-20T01:30:00Z",
  },
  {
    id: "SK-202602",
    name: "财务系统回调写入",
    prefix: "sys_4d1f7b03",
    scope: "read_write",
    description: "接收 ERP 付款确认并回写单据状态",
    enabled: true,
    revoked: false,
    createdAt: "2026-12-10T06:15:00Z",
    expiresAt: "2027-06-30",
    lastUsedAt: "2026-12-19T14:05:00Z",
  },
  {
    id: "SK-202603",
    name: "旧版迁移脚本",
    prefix: "sys_7c2e5a90",
    scope: "read",
    description: "已完成历史数据迁移，已停用待吊销",
    enabled: false,
    revoked: false,
    createdAt: "2026-11-05T03:40:00Z",
    expiresAt: "2026-12-31",
    lastUsedAt: "2026-11-18T10:20:00Z",
  },
];

export function parseSystemApiKeys(raw: string): SystemApiKey[] {
  try {
    return z.array(systemApiKeySchema).parse(JSON.parse(raw));
  } catch {
    return initialSystemApiKeys;
  }
}

export function createClientKeyPreview(): { token: string; prefix: string } {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  const body = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const token = `sys_${body}`;
  return { token, prefix: token.slice(0, 12) };
}

export function getApiKeyStatus(
  item: SystemApiKey,
  todayDate = "2026-12-20",
): { label: string; tone: "success" | "warning" | "error" | "neutral" } {
  if (item.revoked) return { label: "已吊销", tone: "error" };
  if (item.expiresAt && item.expiresAt < todayDate) return { label: "已过期", tone: "warning" };
  if (!item.enabled) return { label: "已停用", tone: "neutral" };
  return { label: "生效中", tone: "success" };
}
