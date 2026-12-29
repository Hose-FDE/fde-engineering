import { z } from "zod";

export const todoBoxSchema = z.enum(["pending", "initiated", "done", "cc"]);
export type TodoBox = z.infer<typeof todoBoxSchema>;

export const approvalModeSchema = z.enum(["any", "all", "vote"]);
export type ApprovalMode = z.infer<typeof approvalModeSchema>;

export const APPROVAL_MODE_LABELS: Record<ApprovalMode, string> = {
  any: "或签",
  all: "会签",
  vote: "投票",
};

export const todoStatusSchema = z.enum(["pending", "approved", "rejected", "withdrawn"]);
export type TodoStatus = z.infer<typeof todoStatusSchema>;

export const TODO_STATUS_META = {
  pending: { label: "待处理", tone: "warning" },
  approved: { label: "已通过", tone: "success" },
  rejected: { label: "已退回", tone: "error" },
  withdrawn: { label: "已撤回", tone: "neutral" },
} as const;

export const todoStepSchema = z.object({
  id: z.string(),
  title: z.string(),
  assignee: z.string(),
  role: z.string().optional(),
  state: z.enum(["completed", "current", "rejected", "pending"]),
  actedAt: z.string().optional(),
  comment: z.string().optional(),
});
export type TodoStep = z.infer<typeof todoStepSchema>;

export const todoCommentSchema = z.object({
  id: z.string(),
  author: z.string(),
  authorRole: z.string().optional(),
  content: z.string(),
  createdAt: z.iso.datetime(),
  replyToId: z.string().optional(),
  replyToAuthor: z.string().optional(),
});
export type TodoComment = z.infer<typeof todoCommentSchema>;

export const todoTaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  bizType: z.string().min(1),
  refId: z.string().min(1),
  applicant: z.string().min(1),
  applicantDept: z.string().min(1),
  assignee: z.string().min(1),
  ccUsers: z.array(z.string()),
  approvalMode: approvalModeSchema,
  status: todoStatusSchema,
  amountCents: z.number().int().nonnegative(),
  summary: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  dueDate: z.string(),
  steps: z.array(todoStepSchema),
  comments: z.array(todoCommentSchema),
});
export type TodoTask = z.infer<typeof todoTaskSchema>;

export const delegationRuleSchema = z.object({
  id: z.string().min(1),
  fromUser: z.string().min(1),
  toUser: z.string().min(1),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  scope: z.string().min(1),
  enabled: z.boolean(),
});
export type DelegationRule = z.infer<typeof delegationRuleSchema>;

export const TODO_TASKS_STORAGE_KEY = "fde.todos.tasks.v1";
export const TODO_DELEGATIONS_STORAGE_KEY = "fde.todos.delegations.v1";

export const TODO_CANDIDATE_USERS = ["林知远", "陈一诺", "周予安", "许清和", "顾言川"] as const;

export function formatTodoAmount(cents: number): string {
  if (cents <= 0) return "—";
  const integer = Math.floor(cents / 100);
  const fraction = String(cents % 100).padStart(2, "0");
  return `¥${integer.toLocaleString("zh-CN")}.${fraction}`;
}

export function todoBusinessDate(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const part = (name: string) => parts.find((item) => item.type === name)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** 将任务按当前用户视角归类至四个标准待办视图。 */
export function filterTodoTasks(
  tasks: readonly TodoTask[],
  options: {
    box: TodoBox;
    currentUser: string;
    search: string;
    from: string;
    to: string;
  },
): TodoTask[] {
  if (options.from && options.to && options.from > options.to) return [];
  const query = options.search.trim().toLocaleLowerCase("zh-CN");

  return tasks.filter((task) => {
    const inBox =
      options.box === "pending"
        ? task.status === "pending" && task.assignee === options.currentUser
        : options.box === "initiated"
          ? task.applicant === options.currentUser
          : options.box === "done"
            ? task.status !== "pending" &&
              (task.assignee === options.currentUser ||
                task.steps.some((s) => s.assignee === options.currentUser && s.state !== "pending"))
            : task.ccUsers.includes(options.currentUser);

    if (!inBox) return false;
    const date = todoBusinessDate(task.createdAt);
    const matchFrom = !options.from || date >= options.from;
    const matchTo = !options.to || date <= options.to;
    const matchQuery =
      !query ||
      [task.id, task.title, task.refId, task.bizType, task.applicant, task.assignee].some((v) =>
        v.toLocaleLowerCase("zh-CN").includes(query),
      );
    return matchFrom && matchTo && matchQuery;
  });
}

export function countTodoBoxes(
  tasks: readonly TodoTask[],
  currentUser: string,
): Record<TodoBox, number> {
  return {
    pending: filterTodoTasks(tasks, { box: "pending", currentUser, search: "", from: "", to: "" })
      .length,
    initiated: filterTodoTasks(tasks, {
      box: "initiated",
      currentUser,
      search: "",
      from: "",
      to: "",
    }).length,
    done: filterTodoTasks(tasks, { box: "done", currentUser, search: "", from: "", to: "" }).length,
    cc: filterTodoTasks(tasks, { box: "cc", currentUser, search: "", from: "", to: "" }).length,
  };
}

/** 批量交接在途待办任务至目标处理人，并同步更新当前待处理节点。 */
export function batchHandoverTasks(
  tasks: readonly TodoTask[],
  taskIds: readonly string[],
  targetUser: string,
  operator: string,
  nowIso: string,
): TodoTask[] {
  const idSet = new Set(taskIds);
  return tasks.map((task) => {
    if (!idSet.has(task.id) || task.status !== "pending") return task;
    return {
      ...task,
      assignee: targetUser,
      updatedAt: nowIso,
      steps: task.steps.map((step) =>
        step.state === "current"
          ? {
              ...step,
              assignee: targetUser,
              comment: `${operator} 已将此在途任务交接给 ${targetUser}。`,
            }
          : step,
      ),
    };
  });
}

export function decideTodoTask(
  tasks: readonly TodoTask[],
  taskId: string,
  decision: "approved" | "rejected",
  comment: string,
  operator: string,
  nowIso: string,
): TodoTask[] {
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    return {
      ...task,
      status: decision,
      updatedAt: nowIso,
      steps: task.steps.map((step, index) => {
        if (step.state === "current") {
          return {
            ...step,
            assignee: operator,
            state: decision === "approved" ? "completed" : "rejected",
            actedAt: nowIso,
            comment: comment || (decision === "approved" ? "核对通过。" : "已退回待修改。"),
          };
        }
        if (
          index === task.steps.length - 1 &&
          step.state === "pending" &&
          decision === "approved"
        ) {
          return { ...step, state: "completed", actedAt: nowIso };
        }
        return step;
      }),
    };
  });
}

export function withdrawTodoTask(
  tasks: readonly TodoTask[],
  taskId: string,
  nowIso: string,
): TodoTask[] {
  return tasks.map((task) => {
    if (task.id !== taskId || task.status !== "pending") return task;
    return {
      ...task,
      status: "withdrawn",
      updatedAt: nowIso,
      steps: task.steps.map((step) =>
        step.state === "current"
          ? { ...step, state: "pending", comment: "发起人已撤回该申请。" }
          : step,
      ),
    };
  });
}

export function parseTodoTasks(raw: string): TodoTask[] {
  try {
    return z.array(todoTaskSchema).parse(JSON.parse(raw));
  } catch {
    return initialTodoTasks;
  }
}

export function parseDelegationRules(raw: string): DelegationRule[] {
  try {
    return z.array(delegationRuleSchema).parse(JSON.parse(raw));
  } catch {
    return initialDelegationRules;
  }
}

export const initialTodoTasks: TodoTask[] = [
  {
    id: "TD-202601",
    title: "星河科技 · 研发协作平台二期交付验收",
    bizType: "交付审核",
    refId: "RV-202601",
    applicant: "陈一诺",
    applicantDept: "交付一组",
    assignee: "林知远",
    ccUsers: ["周予安"],
    approvalMode: "all",
    status: "pending",
    amountCents: 18600000,
    summary: "二期交付范围、接口联调清单与客户验收确认书已上传，请复核。",
    createdAt: "2026-12-20T02:32:00Z",
    updatedAt: "2026-12-20T02:32:00Z",
    dueDate: "2026-12-22",
    steps: [
      {
        id: "TD-202601-1",
        title: "提交审核申请",
        assignee: "陈一诺",
        role: "实施顾问",
        state: "completed",
        actedAt: "2026-12-20T02:32:00Z",
        comment: "已附带验收清单与里程碑记录。",
      },
      {
        id: "TD-202601-2",
        title: "交付负责人会签",
        assignee: "林知远",
        role: "项目负责人",
        state: "current",
      },
      {
        id: "TD-202601-3",
        title: "财务复核归档",
        assignee: "周予安",
        role: "财务复核",
        state: "pending",
      },
    ],
    comments: [
      {
        id: "TDC-1",
        author: "陈一诺",
        authorRole: "实施顾问",
        content: "@林知远 核心接口压测报告已补充，麻烦优先复核。",
        createdAt: "2026-12-20T03:05:00Z",
      },
    ],
  },
  {
    id: "TD-202602",
    title: "远山集团 · 费用管理工作台立项预算审批",
    bizType: "预算审批",
    refId: "RV-202603",
    applicant: "周予安",
    applicantDept: "财务管理",
    assignee: "林知远",
    ccUsers: ["许清和"],
    approvalMode: "any",
    status: "pending",
    amountCents: 12800000,
    summary: "费用科目已与客户财务确认，需确定人天投入与排期窗口。",
    createdAt: "2026-12-19T03:45:00Z",
    updatedAt: "2026-12-19T03:45:00Z",
    dueDate: "2026-12-23",
    steps: [
      {
        id: "TD-202602-1",
        title: "发起预算申请",
        assignee: "周予安",
        role: "财务复核",
        state: "completed",
        actedAt: "2026-12-19T03:45:00Z",
      },
      {
        id: "TD-202602-2",
        title: "交付评估（或签）",
        assignee: "林知远",
        role: "项目负责人",
        state: "current",
      },
      {
        id: "TD-202602-3",
        title: "立项归档",
        assignee: "林知远",
        role: "终审归档",
        state: "pending",
      },
    ],
    comments: [],
  },
  {
    id: "TD-202603",
    title: "白鹭医疗 · 巡检集成跨部门资源申请",
    bizType: "资源协调",
    refId: "RV-202606",
    applicant: "林知远",
    applicantDept: "交付中心",
    assignee: "许清和",
    ccUsers: ["陈一诺"],
    approvalMode: "vote",
    status: "pending",
    amountCents: 7350000,
    summary: "申请产品研发支援 2 名工程师协助联调设备台账接口。",
    createdAt: "2026-12-18T06:20:00Z",
    updatedAt: "2026-12-18T06:20:00Z",
    dueDate: "2026-12-24",
    steps: [
      {
        id: "TD-202603-1",
        title: "提交申请",
        assignee: "林知远",
        role: "项目负责人",
        state: "completed",
        actedAt: "2026-12-18T06:20:00Z",
      },
      {
        id: "TD-202603-2",
        title: "研发负责人投票确认",
        assignee: "许清和",
        role: "解决方案架构师",
        state: "current",
      },
      {
        id: "TD-202603-3",
        title: "资源锁定",
        assignee: "综合运营",
        role: "运营专员",
        state: "pending",
      },
    ],
    comments: [],
  },
  {
    id: "TD-202604",
    title: "青禾制造 · 采购审批流程集成上线放行",
    bizType: "发布审批",
    refId: "RV-202602",
    applicant: "陈一诺",
    applicantDept: "交付一组",
    assignee: "林知远",
    ccUsers: ["周予安", "林知远"],
    approvalMode: "all",
    status: "approved",
    amountCents: 6850000,
    summary: "灰度验证 3 天零异常，申请正式放行上线。",
    createdAt: "2026-12-17T04:10:00Z",
    updatedAt: "2026-12-18T01:15:00Z",
    dueDate: "2026-12-19",
    steps: [
      {
        id: "TD-202604-1",
        title: "提交放行单",
        assignee: "陈一诺",
        role: "实施顾问",
        state: "completed",
        actedAt: "2026-12-17T04:10:00Z",
      },
      {
        id: "TD-202604-2",
        title: "交付复核审批",
        assignee: "林知远",
        role: "项目负责人",
        state: "completed",
        actedAt: "2026-12-18T01:15:00Z",
        comment: "已验证回滚预案，同意上线。",
      },
      {
        id: "TD-202604-3",
        title: "上线归档",
        assignee: "周予安",
        role: "财务复核",
        state: "completed",
        actedAt: "2026-12-18T01:15:00Z",
      },
    ],
    comments: [],
  },
  {
    id: "TD-202605",
    title: "云帆物流 · 运单数据同步服务异常评审",
    bizType: "交付审核",
    refId: "RV-202604",
    applicant: "林知远",
    applicantDept: "交付中心",
    assignee: "顾言川",
    ccUsers: ["林知远"],
    approvalMode: "any",
    status: "rejected",
    amountCents: 4250000,
    summary: "同步服务重试策略尚未涵盖下游限流场景。",
    createdAt: "2026-12-16T08:30:00Z",
    updatedAt: "2026-12-17T02:00:00Z",
    dueDate: "2026-12-18",
    steps: [
      {
        id: "TD-202605-1",
        title: "发起评审",
        assignee: "林知远",
        role: "项目负责人",
        state: "completed",
        actedAt: "2026-12-16T08:30:00Z",
      },
      {
        id: "TD-202605-2",
        title: "技术复核",
        assignee: "顾言川",
        role: "前端工程师",
        state: "rejected",
        actedAt: "2026-12-17T02:00:00Z",
        comment: "请补充接口异常处理方案后重新提交。",
      },
      {
        id: "TD-202605-3",
        title: "结果归档",
        assignee: "财务复核",
        state: "pending",
      },
    ],
    comments: [],
  },
  {
    id: "TD-202606",
    title: "知行教育 · 招生线索审批流程权限变更",
    bizType: "权限变更",
    refId: "RV-202611",
    applicant: "许清和",
    applicantDept: "产品研发",
    assignee: "周予安",
    ccUsers: ["林知远"],
    approvalMode: "any",
    status: "pending",
    amountCents: 0,
    summary: "新增区域主管数据查看范围，已附变更影响评估。",
    createdAt: "2026-12-15T05:00:00Z",
    updatedAt: "2026-12-15T05:00:00Z",
    dueDate: "2026-12-26",
    steps: [
      {
        id: "TD-202606-1",
        title: "提交申请",
        assignee: "许清和",
        role: "解决方案架构师",
        state: "completed",
        actedAt: "2026-12-15T05:00:00Z",
      },
      {
        id: "TD-202606-2",
        title: "安全复核",
        assignee: "周予安",
        role: "财务复核",
        state: "current",
      },
    ],
    comments: [],
  },
];

export const initialDelegationRules: DelegationRule[] = [
  {
    id: "DG-01",
    fromUser: "林知远",
    toUser: "陈一诺",
    startDate: "2026-12-28",
    endDate: "2026-12-31",
    scope: "交付审核、发布审批",
    enabled: false,
  },
];
