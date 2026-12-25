import { z } from "zod";

export const orgStatusSchema = z.enum(["active", "inactive"]);
export type OrgStatus = z.infer<typeof orgStatusSchema>;

export const ORG_STATUS_META = {
  active: { label: "在职", tone: "success" },
  inactive: { label: "已停用", tone: "neutral" },
} as const;

export const departmentSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "部门名称至少 2 个字").max(40, "部门名称最多 40 个字"),
  parentId: z.string().nullable(),
  order: z.number().int().default(0),
});

export type DepartmentNode = z.infer<typeof departmentSchema>;

export const positionSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "职位名称至少 2 个字").max(40, "职位名称最多 40 个字"),
  code: z.string().trim().min(1, "请输入职位编码").max(30, "职位编码最多 30 个字"),
  description: z.string().trim().max(120, "说明最多 120 个字").default(""),
  status: orgStatusSchema,
});

export type Position = z.infer<typeof positionSchema>;

export const membershipSchema = z.object({
  departmentId: z.string().min(1),
  positionId: z.string().nullable(),
  isPrimary: z.boolean(),
  isHead: z.boolean(),
});

export type Membership = z.infer<typeof membershipSchema>;

export const orgMemberSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "姓名至少 2 个字").max(30, "姓名最多 30 个字"),
  email: z.string().trim().email("请输入有效的邮箱地址").max(80, "邮箱最多 80 个字"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{6,20}$/, "请输入有效的联系电话（6–20 位数字或连字符）"),
  status: orgStatusSchema,
  directManagerId: z.string().nullable(),
  memberships: z.array(membershipSchema).min(1, "至少需要关联一个部门"),
  updatedAt: z.iso.datetime(),
});

export type OrgMember = z.infer<typeof orgMemberSchema>;

export const ORG_DEPTS_STORAGE_KEY = "fde.org.departments.v1";
export const ORG_POSITIONS_STORAGE_KEY = "fde.org.positions.v1";
export const ORG_MEMBERS_STORAGE_KEY = "fde.org.members.v1";

export const initialDepartments: DepartmentNode[] = [
  { id: "dept-hq", name: "合思总部", parentId: null, order: 10 },
  { id: "dept-delivery", name: "交付中心", parentId: "dept-hq", order: 10 },
  { id: "dept-delivery-1", name: "交付一组", parentId: "dept-delivery", order: 10 },
  { id: "dept-delivery-2", name: "交付二组", parentId: "dept-delivery", order: 20 },
  { id: "dept-finance", name: "财务管理", parentId: "dept-hq", order: 20 },
  { id: "dept-rd", name: "产品研发", parentId: "dept-hq", order: 30 },
  { id: "dept-ops", name: "综合运营", parentId: "dept-hq", order: 40 },
];

export const initialPositions: Position[] = [
  {
    id: "pos-lead",
    name: "项目负责人",
    code: "PM-LEAD",
    description: "负责交付项目整体统筹",
    status: "active",
  },
  {
    id: "pos-consultant",
    name: "实施顾问",
    code: "CONSULTANT",
    description: "负责客户方案实施",
    status: "active",
  },
  {
    id: "pos-finance",
    name: "财务复核",
    code: "FIN-REV",
    description: "负责金额核对与归档",
    status: "active",
  },
  {
    id: "pos-arch",
    name: "解决方案架构师",
    code: "SOL-ARCH",
    description: "负责技术与集成方案",
    status: "active",
  },
  {
    id: "pos-fe",
    name: "前端工程师",
    code: "FE-ENG",
    description: "负责界面与交互交付",
    status: "active",
  },
  {
    id: "pos-ops",
    name: "运营专员",
    code: "OPS-SPEC",
    description: "负责流程与数据运营",
    status: "active",
  },
];

export const initialOrgMembers: OrgMember[] = [
  {
    id: "CT-1001",
    name: "林知远",
    email: "lin.zhiyuan@example.com",
    phone: "138-0013-8001",
    status: "active",
    directManagerId: null,
    memberships: [
      { departmentId: "dept-delivery", positionId: "pos-lead", isPrimary: true, isHead: true },
      { departmentId: "dept-delivery-1", positionId: "pos-lead", isPrimary: false, isHead: true },
    ],
    updatedAt: "2026-12-20T02:00:00Z",
  },
  {
    id: "CT-1002",
    name: "陈一诺",
    email: "chen.yinuo@example.com",
    phone: "138-0013-8002",
    status: "active",
    directManagerId: "CT-1001",
    memberships: [
      {
        departmentId: "dept-delivery-1",
        positionId: "pos-consultant",
        isPrimary: true,
        isHead: false,
      },
    ],
    updatedAt: "2026-12-19T06:30:00Z",
  },
  {
    id: "CT-1003",
    name: "周予安",
    email: "zhou.yuan@example.com",
    phone: "138-0013-8003",
    status: "active",
    directManagerId: null,
    memberships: [
      { departmentId: "dept-finance", positionId: "pos-finance", isPrimary: true, isHead: true },
      {
        departmentId: "dept-delivery-2",
        positionId: "pos-finance",
        isPrimary: false,
        isHead: false,
      },
    ],
    updatedAt: "2026-12-18T08:10:00Z",
  },
  {
    id: "CT-1004",
    name: "许清和",
    email: "xu.qinghe@example.com",
    phone: "138-0013-8004",
    status: "active",
    directManagerId: "CT-1001",
    memberships: [
      { departmentId: "dept-rd", positionId: "pos-arch", isPrimary: true, isHead: true },
    ],
    updatedAt: "2026-12-17T03:45:00Z",
  },
  {
    id: "CT-1005",
    name: "沈嘉宁",
    email: "shen.jianing@example.com",
    phone: "138-0013-8005",
    status: "inactive",
    directManagerId: "CT-1003",
    memberships: [
      { departmentId: "dept-ops", positionId: "pos-ops", isPrimary: true, isHead: false },
    ],
    updatedAt: "2026-12-15T05:20:00Z",
  },
  {
    id: "CT-1006",
    name: "顾言川",
    email: "gu.yanchuan@example.com",
    phone: "138-0013-8006",
    status: "active",
    directManagerId: "CT-1004",
    memberships: [
      { departmentId: "dept-rd", positionId: "pos-fe", isPrimary: true, isHead: false },
      { departmentId: "dept-delivery-2", positionId: "pos-fe", isPrimary: false, isHead: false },
    ],
    updatedAt: "2026-12-14T09:00:00Z",
  },
];

export type DepartmentTreeItem = DepartmentNode & {
  children: DepartmentTreeItem[];
};

export function buildDepartmentTree(departments: readonly DepartmentNode[]): DepartmentTreeItem[] {
  const byParent = new Map<string | null, DepartmentNode[]>();
  for (const dept of departments) {
    const key = dept.parentId;
    const bucket = byParent.get(key) ?? [];
    bucket.push(dept);
    byParent.set(key, bucket);
  }
  const build = (parentId: string | null): DepartmentTreeItem[] =>
    (byParent.get(parentId) ?? [])
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((dept) => ({ ...dept, children: build(dept.id) }));
  return build(null);
}

/** 返回指定部门及其所有子孙部门 ID 集合。 */
export function getDepartmentSubtreeIds(
  departments: readonly DepartmentNode[],
  rootId: string,
): Set<string> {
  const result = new Set<string>([rootId]);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const dept of departments) {
      if (dept.parentId && result.has(dept.parentId) && !result.has(dept.id)) {
        result.add(dept.id);
        expanded = true;
      }
    }
  }
  return result;
}

export function getDepartmentPath(
  departments: readonly DepartmentNode[],
  departmentId: string,
): string {
  const map = new Map(departments.map((d) => [d.id, d]));
  const parts: string[] = [];
  let cursor = map.get(departmentId);
  const visited = new Set<string>();
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    parts.unshift(cursor.name);
    cursor = cursor.parentId ? map.get(cursor.parentId) : undefined;
  }
  return parts.join(" / ");
}

/** 校验设置直属上级是否会产生自我汇报或循环汇报链路。 */
export function wouldCreateManagerCycle(
  members: readonly OrgMember[],
  memberId: string,
  candidateManagerId: string | null,
): boolean {
  if (!candidateManagerId) return false;
  if (memberId === candidateManagerId) return true;
  const managerMap = new Map(members.map((m) => [m.id, m.directManagerId]));
  let cursor: string | null | undefined = candidateManagerId;
  const visited = new Set<string>();
  while (cursor) {
    if (cursor === memberId) return true;
    if (visited.has(cursor)) break;
    visited.add(cursor);
    cursor = managerMap.get(cursor);
  }
  return false;
}

/** 确保成员至少有一个主部门且恰好只有一个主部门。 */
export function normalizeMemberships(memberships: readonly Membership[]): Membership[] {
  if (memberships.length === 0) return [];
  const hasPrimary = memberships.some((item) => item.isPrimary);
  let seenPrimary = false;
  return memberships.map((item, idx) => {
    const isPrimary = !hasPrimary ? idx === 0 : item.isPrimary && !seenPrimary;
    if (isPrimary) seenPrimary = true;
    return { ...item, isPrimary };
  });
}

export function filterOrgMembers(
  members: readonly OrgMember[],
  departments: readonly DepartmentNode[],
  options: {
    search: string;
    departmentId: string | "all";
    includeChildren: boolean;
    status: OrgStatus | "all";
  },
): OrgMember[] {
  const allowedDepts =
    options.departmentId === "all"
      ? null
      : options.includeChildren
        ? getDepartmentSubtreeIds(departments, options.departmentId)
        : new Set([options.departmentId]);
  const query = options.search.trim().toLocaleLowerCase("zh-CN");

  return members.filter((member) => {
    const deptMatch =
      !allowedDepts || member.memberships.some((item) => allowedDepts.has(item.departmentId));
    const statusMatch = options.status === "all" || member.status === options.status;
    const queryMatch =
      !query ||
      [member.id, member.name, member.email, member.phone].some((v) =>
        v.toLocaleLowerCase("zh-CN").includes(query),
      );
    return deptMatch && statusMatch && queryMatch;
  });
}

export function parseDepartments(raw: string): DepartmentNode[] {
  try {
    return z.array(departmentSchema).parse(JSON.parse(raw));
  } catch {
    return initialDepartments;
  }
}

export function parsePositions(raw: string): Position[] {
  try {
    return z.array(positionSchema).parse(JSON.parse(raw));
  } catch {
    return initialPositions;
  }
}

export function parseOrgMembers(raw: string): OrgMember[] {
  try {
    return z.array(orgMemberSchema).parse(JSON.parse(raw));
  } catch {
    return initialOrgMembers;
  }
}

export type CsvImportPreviewRow = {
  line: number;
  name: string;
  email: string;
  phone: string;
  departmentName: string;
  positionName: string;
  isHead: boolean;
  departmentId: string | null;
  positionId: string | null;
  error: string | null;
};

/** 简单解析 CSV 行（兼容双引号包裹与 BOM）并进行整表预校验。 */
export function validateOrgCsvImport(
  csvText: string,
  departments: readonly DepartmentNode[],
  positions: readonly Position[],
  existingMembers: readonly OrgMember[],
): CsvImportPreviewRow[] {
  const cleaned = csvText.replace(/^\uFEFF/, "").trim();
  if (!cleaned) return [];
  const lines = cleaned.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) return [];
  const firstCells = lines[0]!.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
  const hasHeader = firstCells.some((c) => c === "姓名" || c === "邮箱" || c === "部门");
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const existingEmails = new Set(existingMembers.map((m) => m.email.toLowerCase()));
  const seenEmails = new Set<string>();
  const deptByName = new Map(departments.map((d) => [d.name, d.id]));
  const posByName = new Map(positions.map((p) => [p.name, p.id]));

  return dataLines.map((rawLine, idx) => {
    const cells = rawLine.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const [
      name = "",
      email = "",
      phone = "",
      departmentName = "",
      positionName = "",
      headFlag = "",
    ] = cells;
    const line = idx + (hasHeader ? 2 : 1);
    const errors: string[] = [];

    if (name.length < 2) errors.push("姓名至少 2 个字");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push("邮箱格式无效");
    else if (existingEmails.has(email.toLowerCase())) errors.push("邮箱已存在");
    else if (seenEmails.has(email.toLowerCase())) errors.push("文件内邮箱重复");
    if (!/^[0-9+\-\s]{6,20}$/.test(phone)) errors.push("电话格式无效");
    const departmentId = deptByName.get(departmentName) ?? null;
    if (!departmentId) errors.push(`未找到部门「${departmentName || "空"}」`);
    const positionId = positionName ? (posByName.get(positionName) ?? null) : null;
    if (positionName && !positionId) errors.push(`未找到职位「${positionName}」`);

    if (email) seenEmails.add(email.toLowerCase());
    return {
      line,
      name,
      email,
      phone,
      departmentName,
      positionName,
      isHead: headFlag === "是" || headFlag.toLowerCase() === "true",
      departmentId,
      positionId,
      error: errors.length > 0 ? errors.join("；") : null,
    };
  });
}

export const ORG_CSV_TEMPLATE =
  "\uFEFF姓名,邮箱,联系电话,部门,职位,是否负责人\r\n宋明远,song.mingyuan@example.com,138-0013-9000,交付一组,实施顾问,否\r\n";
