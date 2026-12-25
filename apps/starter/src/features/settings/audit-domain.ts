import { z } from "zod";

export const auditResultSchema = z.enum(["success", "failed", "denied"]);
export type AuditResult = z.infer<typeof auditResultSchema>;

export const AUDIT_RESULT_META = {
  success: { label: "成功", tone: "success" },
  failed: { label: "失败", tone: "error" },
  denied: { label: "拒绝", tone: "warning" },
} as const;

export const auditActionSchema = z.enum([
  "create",
  "update",
  "delete",
  "approve",
  "reject",
  "export",
  "login",
  "config",
]);
export type AuditAction = z.infer<typeof auditActionSchema>;

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  create: "新增",
  update: "变更",
  delete: "删除",
  approve: "审批通过",
  reject: "审批退回",
  export: "数据导出",
  login: "登录认证",
  config: "系统配置",
};

const auditValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
export type AuditValue = z.infer<typeof auditValueSchema>;

export const auditLogSchema = z.object({
  id: z.string().min(1),
  timestamp: z.iso.datetime(),
  actor: z.string().min(1),
  actorDept: z.string().min(1),
  action: auditActionSchema,
  resource: z.string().min(1),
  recordId: z.string().min(1),
  summary: z.string().min(1),
  result: auditResultSchema,
  ip: z.string().min(1),
  requestId: z.string().min(1),
  before: z.record(z.string(), auditValueSchema).optional(),
  after: z.record(z.string(), auditValueSchema).optional(),
});

export type AuditLogEntry = z.infer<typeof auditLogSchema>;

export const AUDIT_LOGS_STORAGE_KEY = "fde.audit.logs.v1";

/** 需要自动脱敏展示的敏感字段名（大小写不敏感匹配）。 */
export const SENSITIVE_AUDIT_KEYS = new Set([
  "password",
  "passwd",
  "token",
  "accesstoken",
  "refreshtoken",
  "apikey",
  "secret",
  "clientsecret",
  "phone",
  "mobile",
  "idnumber",
  "bankaccount",
  "webhooksecret",
]);

export function isSensitiveField(field: string): boolean {
  const normalized = field.replace(/[_-]/g, "").toLowerCase();
  if (SENSITIVE_AUDIT_KEYS.has(normalized)) return true;
  return (
    normalized.includes("password") ||
    normalized.includes("secret") ||
    normalized.includes("token") ||
    normalized.includes("apikey") ||
    normalized.includes("idnumber")
  );
}

export function formatAuditFieldValue(field: string, value: AuditValue | undefined): string {
  if (value === undefined) return "—";
  if (value === null) return "空";
  if (isSensitiveField(field)) return "******";
  if (typeof value === "boolean") return value ? "是" : "否";
  return String(value);
}

export type AuditDiffRow = {
  field: string;
  before: string;
  after: string;
  changed: boolean;
  redacted: boolean;
};

/** 计算变更前后字段级差异，并自动对敏感字段执行脱敏掩码。 */
export function computeAuditDiff(
  before?: Record<string, AuditValue>,
  after?: Record<string, AuditValue>,
): AuditDiffRow[] {
  const keys = Array.from(new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]));
  return keys.map((field) => {
    const rawBefore = before?.[field];
    const rawAfter = after?.[field];
    const redacted = isSensitiveField(field);
    return {
      field,
      before: formatAuditFieldValue(field, rawBefore),
      after: formatAuditFieldValue(field, rawAfter),
      changed: rawBefore !== rawAfter,
      redacted,
    };
  });
}

export function auditBusinessDate(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const part = (name: string) => parts.find((item) => item.type === name)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export type AuditFilters = {
  search: string;
  action: AuditAction | "all";
  result: AuditResult | "all";
  from: string;
  to: string;
};

export const emptyAuditFilters: AuditFilters = {
  search: "",
  action: "all",
  result: "all",
  from: "",
  to: "",
};

export function filterAuditLogs(
  logs: readonly AuditLogEntry[],
  filters: AuditFilters,
): AuditLogEntry[] {
  if (filters.from && filters.to && filters.from > filters.to) return [];
  const query = filters.search.trim().toLocaleLowerCase("zh-CN");
  return logs.filter((entry) => {
    const date = auditBusinessDate(entry.timestamp);
    const matchQuery =
      !query ||
      [
        entry.id,
        entry.actor,
        entry.resource,
        entry.recordId,
        entry.summary,
        entry.requestId,
        entry.ip,
      ].some((field) => field.toLocaleLowerCase("zh-CN").includes(query));
    const matchAction = filters.action === "all" || entry.action === filters.action;
    const matchResult = filters.result === "all" || entry.result === filters.result;
    const matchFrom = !filters.from || date >= filters.from;
    const matchTo = !filters.to || date <= filters.to;
    return matchQuery && matchAction && matchResult && matchFrom && matchTo;
  });
}

function escapeCsvCell(raw: string): string {
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(raw);
  const safe = needsFormulaGuard ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function buildAuditLogsCsv(logs: readonly AuditLogEntry[]): string {
  const header = [
    "日志编号",
    "发生时间",
    "操作人",
    "所属部门",
    "动作类型",
    "目标资源",
    "记录编号",
    "结果",
    "来源 IP",
    "请求编号",
    "变更摘要",
  ];
  const rows = logs.map((entry) =>
    [
      entry.id,
      entry.timestamp,
      entry.actor,
      entry.actorDept,
      AUDIT_ACTION_LABELS[entry.action],
      entry.resource,
      entry.recordId,
      AUDIT_RESULT_META[entry.result].label,
      entry.ip,
      entry.requestId,
      entry.summary,
    ]
      .map(escapeCsvCell)
      .join(","),
  );
  return `\uFEFF${[header.map(escapeCsvCell).join(","), ...rows].join("\r\n")}`;
}

export function parseAuditLogs(raw: string): AuditLogEntry[] {
  try {
    return z.array(auditLogSchema).parse(JSON.parse(raw));
  } catch {
    return initialAuditLogs;
  }
}

export const initialAuditLogs: AuditLogEntry[] = [
  {
    id: "AU-20261220-01",
    timestamp: "2026-12-20T09:42:15Z",
    actor: "林知远",
    actorDept: "交付中心",
    action: "config",
    resource: "通知渠道",
    recordId: "CH-FEISHU",
    summary: "更新飞书机器人 Webhook 密钥与推送开关",
    result: "success",
    ip: "10.24.18.102",
    requestId: "req_9f4b21a8e1",
    before: {
      channelName: "飞书机器人",
      enabled: false,
      webhookSecret: "sec_old_1102",
      retryCount: 2,
    },
    after: {
      channelName: "飞书机器人",
      enabled: true,
      webhookSecret: "sec_new_9821",
      retryCount: 3,
    },
  },
  {
    id: "AU-20261220-02",
    timestamp: "2026-12-20T08:15:30Z",
    actor: "周予安",
    actorDept: "财务管理",
    action: "approve",
    resource: "审核记录",
    recordId: "RV-202602",
    summary: "青禾制造 · 采购审批流程集成 核对通过",
    result: "success",
    ip: "10.24.16.45",
    requestId: "req_7c1d88f204",
    before: { status: "待审核", reviewer: "待指派", amountYuan: "68500.00" },
    after: { status: "已通过", reviewer: "周予安", amountYuan: "68500.00" },
  },
  {
    id: "AU-20261220-03",
    timestamp: "2026-12-20T06:50:11Z",
    actor: "陈一诺",
    actorDept: "交付一组",
    action: "update",
    resource: "组织成员",
    recordId: "CT-1002",
    summary: "变更联系电话与直属上级信息",
    result: "success",
    ip: "10.24.18.77",
    requestId: "req_5a9e30c412",
    before: {
      name: "陈一诺",
      phone: "138-0013-0000",
      apiKey: "fde_old_token_xx",
      directManager: "周予安",
    },
    after: {
      name: "陈一诺",
      phone: "138-0013-8002",
      apiKey: "fde_new_token_yy",
      directManager: "林知远",
    },
  },
  {
    id: "AU-20261219-04",
    timestamp: "2026-12-19T14:22:08Z",
    actor: "许清和",
    actorDept: "产品研发",
    action: "export",
    resource: "审核记录",
    recordId: "BATCH-12",
    summary: "导出 12 条当前筛选审核记录（CSV）",
    result: "success",
    ip: "10.24.22.19",
    requestId: "req_3e7b11d908",
    after: { rowCount: 12, format: "CSV", filterStatus: "全部" },
  },
  {
    id: "AU-20261219-05",
    timestamp: "2026-12-19T10:08:44Z",
    actor: "沈嘉宁",
    actorDept: "综合运营",
    action: "login",
    resource: "账号认证",
    recordId: "CT-1005",
    summary: "已停用账号尝试登录工作台",
    result: "denied",
    ip: "172.16.40.88",
    requestId: "req_2b8f64a177",
    before: { accountStatus: "已停用" },
    after: { accountStatus: "已停用", password: "masked_value_123", reason: "账号已停用" },
  },
  {
    id: "AU-20261219-06",
    timestamp: "2026-12-19T02:05:19Z",
    actor: "顾言川",
    actorDept: "产品研发",
    action: "reject",
    resource: "审核记录",
    recordId: "RV-202604",
    summary: "云帆物流 · 运单数据同步服务 退回补充异常方案",
    result: "success",
    ip: "10.24.22.61",
    requestId: "req_6d4a92e553",
    before: { status: "待审核", note: "等待核对。" },
    after: { status: "已退回", note: "请补充接口异常处理方案。" },
  },
  {
    id: "AU-20261218-07",
    timestamp: "2026-12-18T11:30:02Z",
    actor: "林知远",
    actorDept: "交付中心",
    action: "config",
    resource: "品牌设置",
    recordId: "BRAND-DEFAULT",
    summary: "调整企业租户名称与全站水印配置",
    result: "success",
    ip: "10.24.18.102",
    requestId: "req_1a0c55b832",
    before: { tenantName: "合思科技", watermarkEnabled: false },
    after: { tenantName: "合思FDE", watermarkEnabled: false, tabTitle: "合思企业工作台" },
  },
  {
    id: "AU-20261218-08",
    timestamp: "2026-12-18T07:41:55Z",
    actor: "周予安",
    actorDept: "财务管理",
    action: "delete",
    resource: "个人 API 密钥",
    recordId: "KEY-8812",
    summary: "吊销过期只读接口密钥",
    result: "failed",
    ip: "10.24.16.45",
    requestId: "req_8c3e17f491",
    before: { keyName: "报表同步", token: "fde_abc998811", revoked: false },
    after: {
      keyName: "报表同步",
      token: "fde_abc998811",
      revoked: false,
      error: "密钥正被任务占用",
    },
  },
];
