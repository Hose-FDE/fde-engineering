import { z } from "zod";

export const USER_PROFILE_STORAGE_KEY = "fde.user.profile.v1";
export const USER_SESSION_STORAGE_KEY = "fde.user.session.v1";
export const USER_NOTIF_PREFS_KEY = "fde.user.notifications.v1";
export const USER_API_KEYS_KEY = "fde.user.api-keys.v1";

export const userProfileSchema = z.object({
  name: z.string().trim().min(2, "姓名至少 2 个字").max(30, "姓名最多 30 个字"),
  department: z.string().trim().min(2, "所属部门至少 2 个字").max(40, "所属部门最多 40 个字"),
  title: z.string().trim().min(2, "职务至少 2 个字").max(40, "职务最多 40 个字"),
  email: z.string().trim().email("请输入有效的邮箱地址").max(80, "邮箱最多 80 个字"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{6,20}$/, "请输入有效的联系电话（6–20 位数字或连字符）"),
});

export type UserProfile = z.infer<typeof userProfileSchema>;

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: "林知远",
  department: "交付中心",
  title: "项目负责人",
  email: "lin.zhiyuan@example.com",
  phone: "138-0013-8000",
};

export function parseUserProfile(raw: string): UserProfile {
  try {
    const parsed = userProfileSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_USER_PROFILE;
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

export function parseUserSession(raw: string): boolean {
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "boolean" ? parsed : true;
  } catch {
    return true;
  }
}

export type NotificationChannels = {
  inApp: boolean;
  email: boolean;
  feishu: boolean;
  dingtalk: boolean;
};

export type NotificationPreferences = Record<string, NotificationChannels>;

export const NOTIFICATION_TOPICS = [
  {
    id: "approval",
    label: "审批与待办",
    description: "新审批单指派、催办、通过或退回提醒",
    lockInApp: true,
  },
  {
    id: "comment",
    label: "评论与提及",
    description: "业务记录下的评论回复与 @ 提及通知",
    lockInApp: false,
  },
  {
    id: "system",
    label: "系统公告",
    description: "维护窗口、安全告警与组织架构变更通知",
    lockInApp: true,
  },
] as const;

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  approval: { inApp: true, email: true, feishu: true, dingtalk: false },
  comment: { inApp: true, email: false, feishu: true, dingtalk: false },
  system: { inApp: true, email: true, feishu: false, dingtalk: false },
};

export function parseNotificationPrefs(raw: string): NotificationPreferences {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return DEFAULT_NOTIFICATION_PREFS;
    }
    return { ...DEFAULT_NOTIFICATION_PREFS, ...(parsed as NotificationPreferences) };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export type PersonalApiKey = {
  id: string;
  name: string;
  prefix: string;
  scope: "read" | "read_write";
  createdAt: string;
  expiresAt: string; // "" for never
  revoked: boolean;
};

export function parseApiKeys(raw: string): PersonalApiKey[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PersonalApiKey[]) : [];
  } catch {
    return [];
  }
}

export function generateApiKeyToken(): { token: string; prefix: string } {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  const body = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const token = `fde_${body}`;
  return { token, prefix: token.slice(0, 12) };
}
