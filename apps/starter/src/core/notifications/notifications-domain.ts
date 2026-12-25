import { z } from "zod";

export const notificationCategorySchema = z.enum(["approval", "comment", "system"]);
export type NotificationCategory = z.infer<typeof notificationCategorySchema>;

export const NOTIFICATION_CATEGORY_META: Record<NotificationCategory, { label: string }> = {
  approval: { label: "审批提醒" },
  comment: { label: "评论提及" },
  system: { label: "系统通知" },
};

export const inAppNotificationSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  body: z.string().min(1),
  category: notificationCategorySchema,
  createdAt: z.iso.datetime(),
  read: z.boolean(),
  href: z.string().optional(),
});
export type InAppNotification = z.infer<typeof inAppNotificationSchema>;

export const channelTypeSchema = z.enum(["in_app", "email", "feishu", "dingtalk", "sms"]);
export type ChannelType = z.infer<typeof channelTypeSchema>;

export const notificationChannelSchema = z.object({
  id: z.string().min(1),
  type: channelTypeSchema,
  name: z.string().min(1),
  description: z.string(),
  enabled: z.boolean(),
  endpoint: z.string(),
  updatedAt: z.iso.datetime(),
});
export type NotificationChannel = z.infer<typeof notificationChannelSchema>;

export const notificationTemplateSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  name: z.string().min(1),
  category: notificationCategorySchema,
  channels: z.array(channelTypeSchema),
  subject: z.string().min(1),
  content: z.string().min(1),
  enabled: z.boolean(),
});
export type NotificationTemplate = z.infer<typeof notificationTemplateSchema>;

export const deliveryStatusSchema = z.enum(["delivered", "pending", "failed"]);
export type DeliveryStatus = z.infer<typeof deliveryStatusSchema>;

export const DELIVERY_STATUS_META = {
  delivered: { label: "已送达", tone: "success" },
  pending: { label: "发送中", tone: "warning" },
  failed: { label: "失败", tone: "error" },
} as const;

export const notificationDeliveryLogSchema = z.object({
  id: z.string().min(1),
  sentAt: z.iso.datetime(),
  channel: channelTypeSchema,
  recipient: z.string().min(1),
  templateName: z.string().min(1),
  status: deliveryStatusSchema,
  errorMessage: z.string().optional(),
});
export type NotificationDeliveryLog = z.infer<typeof notificationDeliveryLogSchema>;

export const CHANNEL_LABELS: Record<ChannelType, string> = {
  in_app: "站内信",
  email: "邮件",
  feishu: "飞书",
  dingtalk: "钉钉",
  sms: "短信",
};

export const NOTIFICATIONS_STORAGE_KEY = "fde.notifications.inbox.v1";
export const CHANNELS_STORAGE_KEY = "fde.notifications.channels.v1";
export const TEMPLATES_STORAGE_KEY = "fde.notifications.templates.v1";

export const initialNotifications: InAppNotification[] = [
  {
    id: "NT-20261220-01",
    title: "待审批：星河科技 · 二期交付",
    body: "林知远提交的审核单 RV-202601（¥186,000.00）等待交付复核。",
    category: "approval",
    createdAt: "2026-12-20T09:15:00Z",
    read: false,
    href: "/todos",
  },
  {
    id: "NT-20261220-02",
    title: "陈一诺 在评论中提到了你",
    body: "@林知远 已补充白鹭医疗巡检清单，请抽空复核接口字段。",
    category: "comment",
    createdAt: "2026-12-20T07:40:00Z",
    read: false,
    href: "/reviews?detail=RV-202606",
  },
  {
    id: "NT-20261219-03",
    title: "通知渠道配置已更新",
    body: "飞书机器人 Webhook 已启用，后续审批提醒将同步推送。",
    category: "system",
    createdAt: "2026-12-19T11:20:00Z",
    read: false,
    href: "/settings/notifications",
  },
  {
    id: "NT-20261219-04",
    title: "审批通过：青禾制造 · 采购审批流程集成",
    body: "周予安已通过审核单 RV-202602，记录已归档。",
    category: "approval",
    createdAt: "2026-12-19T05:10:00Z",
    read: true,
    href: "/reviews?detail=RV-202602",
  },
  {
    id: "NT-20261218-05",
    title: "组织架构变更通知",
    body: "产品研发部新增前端工程师成员顾言川，请确认协作范围。",
    category: "system",
    createdAt: "2026-12-18T08:05:00Z",
    read: true,
    href: "/settings/org",
  },
];

export const initialChannels: NotificationChannel[] = [
  {
    id: "ch-in-app",
    type: "in_app",
    name: "站内信",
    description: "工作台顶栏铃铛实时提醒与消息列表归档",
    enabled: true,
    endpoint: "内建消息中心",
    updatedAt: "2026-12-20T02:00:00Z",
  },
  {
    id: "ch-email",
    type: "email",
    name: "企业邮件",
    description: "通过 SMTP 网关发送审批摘要、回执与安全通知",
    enabled: true,
    endpoint: "smtp://mail.example.com:465",
    updatedAt: "2026-12-19T06:30:00Z",
  },
  {
    id: "ch-feishu",
    type: "feishu",
    name: "飞书机器人",
    description: "推送审批卡片与 @提及提醒至飞书群或个人",
    enabled: true,
    endpoint: "https://open.feishu.cn/open-apis/bot/v2/hook/***",
    updatedAt: "2026-12-20T09:42:00Z",
  },
  {
    id: "ch-dingtalk",
    type: "dingtalk",
    name: "钉钉机器人",
    description: "同步发送待办提醒至钉钉企业工作通知",
    enabled: false,
    endpoint: "未配置 Webhook",
    updatedAt: "2026-12-10T04:00:00Z",
  },
  {
    id: "ch-sms",
    type: "sms",
    name: "短信网关",
    description: "仅用于紧急告警与高优先级安全事件通知",
    enabled: false,
    endpoint: "未绑定签名与模板",
    updatedAt: "2026-12-10T04:00:00Z",
  },
];

export const initialTemplates: NotificationTemplate[] = [
  {
    id: "tpl-approval-assigned",
    code: "APPROVAL_ASSIGNED",
    name: "审批待办指派提醒",
    category: "approval",
    channels: ["in_app", "feishu", "email"],
    subject: "您有新的待审批事项：{{title}}",
    content:
      "{{applicant}} 发起的 {{recordId}}（{{amount}}）已流转至「{{node}}」节点，请及时处理。",
    enabled: true,
  },
  {
    id: "tpl-approval-result",
    code: "APPROVAL_RESULT",
    name: "审批结果回执",
    category: "approval",
    channels: ["in_app", "email"],
    subject: "审批结果通知：{{title}}",
    content: "您发起的 {{recordId}} 已被 {{approver}} 处理为「{{result}}」，意见：{{comment}}。",
    enabled: true,
  },
  {
    id: "tpl-comment-mention",
    code: "COMMENT_MENTION",
    name: "评论 @提及通知",
    category: "comment",
    channels: ["in_app", "feishu"],
    subject: "{{author}} 在 {{recordId}} 中提到了你",
    content: "{{author}} 说：{{excerpt}}",
    enabled: true,
  },
  {
    id: "tpl-security-alert",
    code: "SECURITY_ALERT",
    name: "异常访问与账号拦截",
    category: "system",
    channels: ["in_app", "email", "sms"],
    subject: "安全告警：{{event}}",
    content: "检测到来自 {{ip}} 的异常操作（请求编号 {{requestId}}），已按策略拦截。",
    enabled: false,
  },
];

export const initialDeliveryLogs: NotificationDeliveryLog[] = [
  {
    id: "DL-9001",
    sentAt: "2026-12-20T09:15:02Z",
    channel: "feishu",
    recipient: "林知远",
    templateName: "审批待办指派提醒",
    status: "delivered",
  },
  {
    id: "DL-9002",
    sentAt: "2026-12-20T09:15:01Z",
    channel: "in_app",
    recipient: "林知远",
    templateName: "审批待办指派提醒",
    status: "delivered",
  },
  {
    id: "DL-9003",
    sentAt: "2026-12-20T07:40:04Z",
    channel: "feishu",
    recipient: "林知远",
    templateName: "评论 @提及通知",
    status: "delivered",
  },
  {
    id: "DL-9004",
    sentAt: "2026-12-19T14:30:11Z",
    channel: "email",
    recipient: "shen.jianing@example.com",
    templateName: "异常访问与账号拦截",
    status: "failed",
    errorMessage: "SMTP 退信：目标邮箱已冻结",
  },
  {
    id: "DL-9005",
    sentAt: "2026-12-19T05:10:03Z",
    channel: "email",
    recipient: "chen.yinuo@example.com",
    templateName: "审批结果回执",
    status: "delivered",
  },
  {
    id: "DL-9006",
    sentAt: "2026-12-19T05:10:02Z",
    channel: "in_app",
    recipient: "陈一诺",
    templateName: "审批结果回执",
    status: "pending",
  },
];

export function countUnread(items: readonly InAppNotification[]): number {
  return items.reduce((acc, item) => acc + (item.read ? 0 : 1), 0);
}

export function markNotificationRead(
  items: readonly InAppNotification[],
  id: string,
): InAppNotification[] {
  return items.map((item) => (item.id === id ? { ...item, read: true } : item));
}

export function markAllNotificationsRead(items: readonly InAppNotification[]): InAppNotification[] {
  return items.map((item) => (item.read ? item : { ...item, read: true }));
}

export function filterNotifications(
  items: readonly InAppNotification[],
  tab: "all" | "unread",
): InAppNotification[] {
  return tab === "unread" ? items.filter((item) => !item.read) : [...items];
}

export function parseNotifications(raw: string): InAppNotification[] {
  try {
    return z.array(inAppNotificationSchema).parse(JSON.parse(raw));
  } catch {
    return initialNotifications;
  }
}

export function parseChannels(raw: string): NotificationChannel[] {
  try {
    return z.array(notificationChannelSchema).parse(JSON.parse(raw));
  } catch {
    return initialChannels;
  }
}

export function parseTemplates(raw: string): NotificationTemplate[] {
  try {
    return z.array(notificationTemplateSchema).parse(JSON.parse(raw));
  } catch {
    return initialTemplates;
  }
}
