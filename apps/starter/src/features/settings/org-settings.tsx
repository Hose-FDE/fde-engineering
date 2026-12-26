"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Download,
  FolderPlus,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { Cascader } from "@fde/ui/components/advanced-inputs";
import type { CascaderOption } from "@fde/ui/components/advanced-inputs";
import { Badge } from "@fde/ui/components/badge";
import { Button } from "@fde/ui/components/button";
import { Checkbox } from "@fde/ui/components/checkbox";
import { ConfirmLeaveDialog, useDirtyConfirm } from "@fde/ui/components/confirm-leave-dialog";
import { DataTable } from "@fde/ui/components/data-table";
import type { ColumnDef, DataTableColumnMeta } from "@fde/ui/components/data-table";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@fde/ui/components/dialog";
import { FilterBar } from "@fde/ui/components/filter-bar";
import { Input } from "@fde/ui/components/input";
import { Label } from "@fde/ui/components/label";
import { PageContainer } from "@fde/ui/components/page-container";
import { PageHeader } from "@fde/ui/components/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@fde/ui/components/select";
import { StatusPill } from "@fde/ui/components/status-pill";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@fde/ui/components/tabs";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { useSetup } from "@/core/setup/setup-provider";
import { cn } from "@fde/ui/lib/utils";
import {
  ORG_CSV_TEMPLATE,
  ORG_DEPTS_STORAGE_KEY,
  ORG_MEMBERS_STORAGE_KEY,
  ORG_POSITIONS_STORAGE_KEY,
  ORG_STATUS_META,
  buildDepartmentTree,
  filterOrgMembers,
  getDepartmentSubtreeIds,
  initialDepartments,
  initialOrgMembers,
  initialPositions,
  normalizeMemberships,
  orgMemberSchema,
  parseDepartments,
  parseOrgMembers,
  parsePositions,
  positionSchema,
  validateOrgCsvImport,
  wouldCreateManagerCycle,
} from "./org-domain";
import type {
  CsvImportPreviewRow,
  DepartmentNode,
  DepartmentTreeItem,
  Membership,
  OrgMember,
  OrgStatus,
  Position,
} from "./org-domain";

function toCascaderOptions(nodes: DepartmentTreeItem[]): CascaderOption[] {
  return nodes.map((node) => ({
    value: node.id,
    label: node.name,
    children: node.children.length > 0 ? toCascaderOptions(node.children) : undefined,
  }));
}

const getMemberRowId = (row: OrgMember) => row.id;
const getPositionRowId = (row: Position) => row.id;
const EMPTY_DEPTS: DepartmentNode[] = [];
const EMPTY_POSITIONS: Position[] = [];
const EMPTY_MEMBERS: OrgMember[] = [];

export function OrgSettings() {
  const { isDemo } = useSetup();
  const [departments, setDepartments] = useStoredValue(
    ORG_DEPTS_STORAGE_KEY,
    isDemo ? initialDepartments : EMPTY_DEPTS,
    parseDepartments,
  );
  const [positions, setPositions] = useStoredValue(
    ORG_POSITIONS_STORAGE_KEY,
    isDemo ? initialPositions : EMPTY_POSITIONS,
    parsePositions,
  );
  const [members, setMembers] = useStoredValue(
    ORG_MEMBERS_STORAGE_KEY,
    isDemo ? initialOrgMembers : EMPTY_MEMBERS,
    parseOrgMembers,
  );

  const [selectedDeptId, setSelectedDeptId] = useState<string>("all");
  const [includeChildren, setIncludeChildren] = useState(true);
  const [expandedDepts, setExpandedDepts] = useState<string[]>(["dept-hq", "dept-delivery"]);
  const [deptSearch, setDeptSearch] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrgStatus | "all">("all");
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  // 部门新增/编辑
  const [deptDialog, setDeptDialog] = useState<{
    mode: "new" | "edit";
    id?: string;
    name: string;
    parentId: string | null;
  } | null>(null);

  // 成员新增/编辑
  const [memberDialog, setMemberDialog] = useState<{
    mode: "new" | "edit";
    id?: string;
    name: string;
    email: string;
    phone: string;
    status: OrgStatus;
    directManagerId: string | null;
    memberships: Membership[];
  } | null>(null);
  const [memberError, setMemberError] = useState("");
  const [memberDirty, setMemberDirty] = useState(false);
  const { confirmOpen, guardClose, cancelDiscard, confirmDiscard } = useDirtyConfirm(memberDirty);

  // 职位新增/编辑
  const [positionDialog, setPositionDialog] = useState<{
    mode: "new" | "edit";
    id?: string;
    name: string;
    code: string;
    description: string;
    status: OrgStatus;
  } | null>(null);
  const [positionError, setPositionError] = useState("");

  // CSV 预校验导入
  const [importOpen, setImportOpen] = useState(false);
  const [importCsv, setImportCsv] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showNotice = useCallback((msg: string, isError = false) => {
    setNoticeError(isError);
    setNotice(msg);
  }, []);

  const deptTree = useMemo(() => buildDepartmentTree(departments), [departments]);
  const cascaderOptions = useMemo(() => toCascaderOptions(deptTree), [deptTree]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const posMap = useMemo(() => new Map(positions.map((p) => [p.id, p])), [positions]);
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const deptMemberCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const dept of departments) {
      const sub = getDepartmentSubtreeIds(departments, dept.id);
      const count = members.filter((m) =>
        m.memberships.some((ms) => sub.has(ms.departmentId)),
      ).length;
      counts.set(dept.id, count);
    }
    return counts;
  }, [departments, members]);

  const visibleMembers = useMemo(
    () =>
      filterOrgMembers(members, departments, {
        search: memberSearch,
        departmentId: selectedDeptId,
        includeChildren,
        status: statusFilter,
      }),
    [members, departments, memberSearch, selectedDeptId, includeChildren, statusFilter],
  );

  const importPreview = useMemo<CsvImportPreviewRow[]>(
    () => validateOrgCsvImport(importCsv, departments, positions, members),
    [importCsv, departments, positions, members],
  );

  const toggleDeptExpand = (id: string) => {
    setExpandedDepts((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const openNewMember = () => {
    const fallbackDept =
      selectedDeptId !== "all" ? selectedDeptId : (departments[0]?.id ?? "dept-hq");
    setMemberError("");
    setMemberDirty(false);
    setMemberDialog({
      mode: "new",
      name: "",
      email: "",
      phone: "",
      status: "active",
      directManagerId: null,
      memberships: [
        { departmentId: fallbackDept, positionId: null, isPrimary: true, isHead: false },
      ],
    });
  };

  const openEditMember = useCallback((member: OrgMember) => {
    setMemberError("");
    setMemberDirty(false);
    setMemberDialog({
      mode: "edit",
      id: member.id,
      name: member.name,
      email: member.email,
      phone: member.phone,
      status: member.status,
      directManagerId: member.directManagerId,
      memberships: member.memberships.map((m) => ({ ...m })),
    });
  }, []);

  const toggleMemberStatus = useCallback(
    (member: OrgMember) => {
      const next: OrgStatus = member.status === "active" ? "inactive" : "active";
      setMembers((prev) =>
        prev.map((item) =>
          item.id === member.id
            ? { ...item, status: next, updatedAt: new Date().toISOString() }
            : item,
        ),
      );
      showNotice(`已${next === "active" ? "启用" : "停用"}成员「${member.name}」。`);
    },
    [setMembers, showNotice],
  );

  const memberColumns = useMemo<ColumnDef<OrgMember>[]>(
    () => [
      {
        id: "name",
        accessorKey: "name",
        header: "成员 / 邮箱",
        size: 220,
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
              {row.original.name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium">{row.original.name}</p>
              <p className="truncate text-xs text-muted-foreground">{row.original.email}</p>
            </div>
          </div>
        ),
      },
      {
        id: "memberships",
        header: "主部门 / 兼任",
        size: 240,
        enableSorting: false,
        cell: ({ row }) => {
          const ordered = [...row.original.memberships].sort(
            (a, b) => Number(b.isPrimary) - Number(a.isPrimary),
          );
          return (
            <div className="flex flex-wrap gap-1">
              {ordered.map((ms) => {
                const deptName = deptMap.get(ms.departmentId)?.name ?? ms.departmentId;
                return (
                  <Badge
                    key={ms.departmentId}
                    variant={ms.isPrimary ? "secondary" : "outline"}
                    className="gap-1 text-[11px] font-normal"
                  >
                    <span>{deptName}</span>
                    {ms.isPrimary && <span className="text-[10px] text-primary">主</span>}
                    {ms.isHead && <span className="text-[10px] text-amber-600">负责人</span>}
                  </Badge>
                );
              })}
            </div>
          );
        },
      },
      {
        id: "position",
        header: "主职位",
        size: 130,
        cell: ({ row }) => {
          const primary = row.original.memberships.find((m) => m.isPrimary);
          const pos = primary?.positionId ? posMap.get(primary.positionId) : null;
          return <span className="text-xs">{pos?.name ?? "—"}</span>;
        },
      },
      {
        id: "manager",
        header: "直属上级",
        size: 110,
        cell: ({ row }) => {
          const manager = row.original.directManagerId
            ? memberMap.get(row.original.directManagerId)
            : null;
          return <span className="text-xs text-muted-foreground">{manager?.name ?? "—"}</span>;
        },
      },
      {
        id: "phone",
        accessorKey: "phone",
        header: "联系电话",
        size: 140,
        cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.phone}</span>,
      },
      {
        id: "status",
        accessorKey: "status",
        header: "状态",
        size: 100,
        cell: ({ row }) => (
          <StatusPill tone={ORG_STATUS_META[row.original.status].tone}>
            {ORG_STATUS_META[row.original.status].label}
          </StatusPill>
        ),
      },
      {
        id: "actions",
        header: "操作",
        size: 130,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        meta: { fixed: "right", align: "center" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <div className="flex items-center justify-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-primary"
              aria-label={`编辑 ${row.original.name}`}
              onClick={() => openEditMember(row.original)}
            >
              编辑
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground"
              aria-label={`${row.original.status === "active" ? "停用" : "启用"} ${row.original.name}`}
              onClick={() => toggleMemberStatus(row.original)}
            >
              {row.original.status === "active" ? "停用" : "启用"}
            </Button>
          </div>
        ),
      },
    ],
    [deptMap, posMap, memberMap, openEditMember, toggleMemberStatus],
  );

  const positionUsageCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const member of members) {
      for (const ms of member.memberships) {
        if (ms.positionId) map.set(ms.positionId, (map.get(ms.positionId) ?? 0) + 1);
      }
    }
    return map;
  }, [members]);

  const positionColumns = useMemo<ColumnDef<Position>[]>(
    () => [
      { id: "name", accessorKey: "name", header: "职位名称", size: 180 },
      { id: "code", accessorKey: "code", header: "编码", size: 140 },
      { id: "description", accessorKey: "description", header: "职责说明", size: 260 },
      {
        id: "count",
        header: "在任人次",
        size: 100,
        cell: ({ row }) => (
          <span className="tabular-nums">{positionUsageCount.get(row.original.id) ?? 0}</span>
        ),
      },
      {
        id: "status",
        accessorKey: "status",
        header: "状态",
        size: 100,
        cell: ({ row }) => (
          <StatusPill tone={row.original.status === "active" ? "success" : "neutral"}>
            {row.original.status === "active" ? "启用" : "停用"}
          </StatusPill>
        ),
      },
      {
        id: "actions",
        header: "操作",
        size: 160,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        meta: { fixed: "right", align: "center" } satisfies DataTableColumnMeta,
        cell: ({ row }) => {
          const inUse = (positionUsageCount.get(row.original.id) ?? 0) > 0;
          return (
            <div className="flex items-center justify-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-primary"
                onClick={() => {
                  setPositionError("");
                  setPositionDialog({ mode: "edit", ...row.original });
                }}
              >
                编辑
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground"
                onClick={() =>
                  setPositions((prev) =>
                    prev.map((p) =>
                      p.id === row.original.id
                        ? { ...p, status: p.status === "active" ? "inactive" : "active" }
                        : p,
                    ),
                  )
                }
              >
                {row.original.status === "active" ? "停用" : "启用"}
              </Button>
              {!inUse && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`删除职位 ${row.original.name}`}
                  className="size-7 text-muted-foreground hover:text-destructive"
                  onClick={() =>
                    setPositions((prev) => prev.filter((p) => p.id !== row.original.id))
                  }
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [positionUsageCount, setPositions],
  );

  const renderDeptNodes = (nodes: DepartmentTreeItem[], depth = 0): React.ReactNode =>
    nodes
      .filter(
        (node) =>
          !deptSearch.trim() ||
          node.name
            .toLocaleLowerCase("zh-CN")
            .includes(deptSearch.trim().toLocaleLowerCase("zh-CN")) ||
          node.children.length > 0,
      )
      .map((node) => {
        const hasChildren = node.children.length > 0;
        const expanded = expandedDepts.includes(node.id);
        const selected = selectedDeptId === node.id;
        return (
          <div key={node.id}>
            <div
              className={cn(
                "group flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs transition-colors",
                selected ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted",
              )}
              style={{ paddingLeft: `${depth * 14 + 8}px` }}
            >
              {hasChildren ? (
                <button
                  type="button"
                  aria-label={expanded ? `收起 ${node.name}` : `展开 ${node.name}`}
                  onClick={() => toggleDeptExpand(node.id)}
                  className="rounded p-0.5 text-muted-foreground hover:bg-background"
                >
                  {expanded ? (
                    <ChevronDown className="size-3.5" />
                  ) : (
                    <ChevronRight className="size-3.5" />
                  )}
                </button>
              ) : (
                <span className="size-4.5 shrink-0" />
              )}
              <button
                type="button"
                onClick={() => setSelectedDeptId(node.id)}
                className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
              >
                <span className="truncate">{node.name}</span>
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  {deptMemberCounts.get(node.id) ?? 0}
                </span>
              </button>
            </div>
            {hasChildren && expanded && renderDeptNodes(node.children, depth + 1)}
          </div>
        );
      });

  const handleDownloadTemplate = () => {
    const blob = new Blob([ORG_CSV_TEMPLATE], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "organization-import-template.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = () => {
    const validRows = importPreview.filter((row) => !row.error && row.departmentId);
    if (validRows.length === 0) return;
    const now = new Date().toISOString();
    const additions: OrgMember[] = validRows.map((row) => ({
      id: `CT-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      name: row.name,
      email: row.email,
      phone: row.phone,
      status: "active",
      directManagerId: null,
      memberships: [
        {
          departmentId: row.departmentId!,
          positionId: row.positionId,
          isPrimary: true,
          isHead: row.isHead,
        },
      ],
      updatedAt: now,
    }));
    setMembers((prev) => [...additions, ...prev]);
    setImportOpen(false);
    setImportCsv("");
    showNotice(`已成功导入 ${additions.length} 名成员。`);
  };

  return (
    <PageContainer>
      <PageHeader
        title="组织架构"
        description="维护多级部门树、成员主部门与兼任任职、部门负责人、直属上级及职位库。"
        actions={
          <>
            {isDemo && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDepartments(initialDepartments);
                  setPositions(initialPositions);
                  setMembers(initialOrgMembers);
                  setSelectedDeptId("all");
                  showNotice("已恢复默认组织架构数据。");
                }}
              >
                <RotateCcw className="size-4" />
                重置数据
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setImportCsv("");
                setImportOpen(true);
              }}
            >
              <Upload className="size-4" />
              批量导入
            </Button>
            <Button type="button" onClick={openNewMember}>
              <Plus className="size-4" />
              新增成员
            </Button>
          </>
        }
      />

      {notice && (
        <div
          role={noticeError ? "alert" : "status"}
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 text-sm",
            noticeError
              ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
          )}
        >
          {notice}
          <button type="button" className="text-xs underline" onClick={() => setNotice("")}>
            关闭提示
          </button>
        </div>
      )}

      <Tabs defaultValue="members" className="space-y-4">
        <TabsList>
          <TabsTrigger value="members">部门与成员</TabsTrigger>
          <TabsTrigger value="positions">职位管理</TabsTrigger>
        </TabsList>

        <TabsContent value="members">
          <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
            <section
              aria-label="部门目录"
              className="flex flex-col gap-3 rounded-xl border bg-card p-3 text-card-foreground"
            >
              <div className="flex items-center justify-between px-1">
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <Building2 className="size-3.5 text-primary" />
                  部门目录
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="新增部门"
                  className="size-7"
                  onClick={() =>
                    setDeptDialog({
                      mode: "new",
                      name: "",
                      parentId:
                        selectedDeptId === "all" ? (departments[0]?.id ?? null) : selectedDeptId,
                    })
                  }
                >
                  <FolderPlus className="size-3.5" />
                </Button>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
                <Input
                  aria-label="搜索部门"
                  placeholder="搜索部门…"
                  value={deptSearch}
                  onChange={(event) => setDeptSearch(event.target.value)}
                  className="h-8 pl-8 text-xs"
                />
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedDeptId("all")}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs transition-colors",
                    selectedDeptId === "all"
                      ? "bg-primary/10 font-medium text-primary"
                      : "hover:bg-muted",
                  )}
                >
                  <span>全部部门</span>
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {members.length}
                  </span>
                </button>
                {renderDeptNodes(deptTree)}
              </div>
              {selectedDeptId !== "all" && deptMap.get(selectedDeptId) && (
                <div className="mt-auto flex items-center gap-1 border-t pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 flex-1 text-xs"
                    onClick={() => {
                      const target = deptMap.get(selectedDeptId);
                      if (target) {
                        setDeptDialog({
                          mode: "edit",
                          id: target.id,
                          name: target.name,
                          parentId: target.parentId,
                        });
                      }
                    }}
                  >
                    编辑部门
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-destructive hover:text-destructive"
                    onClick={() => {
                      const hasChild = departments.some((d) => d.parentId === selectedDeptId);
                      const hasMember = members.some((m) =>
                        m.memberships.some((ms) => ms.departmentId === selectedDeptId),
                      );
                      if (hasChild || hasMember) {
                        showNotice("仅可删除不含子部门且无成员的空部门。", true);
                        return;
                      }
                      setDepartments((prev) => prev.filter((d) => d.id !== selectedDeptId));
                      setSelectedDeptId("all");
                      showNotice("部门已删除。");
                    }}
                  >
                    删除
                  </Button>
                </div>
              )}
            </section>

            <section
              aria-label="组织成员列表"
              className="min-w-0 overflow-hidden rounded-xl border bg-card text-card-foreground shadow-[0_3px_8px_#192d4b03]"
            >
              <FilterBar>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                  <Input
                    aria-label="搜索组织成员"
                    placeholder="搜索姓名、邮箱、电话…"
                    className="pl-9"
                    value={memberSearch}
                    onChange={(event) => setMemberSearch(event.target.value)}
                  />
                </div>
                <Select
                  value={statusFilter}
                  onValueChange={(value) => {
                    if (value === "all" || value === "active" || value === "inactive") {
                      setStatusFilter(value);
                    }
                  }}
                >
                  <SelectTrigger aria-label="成员状态筛选" className="h-9 w-28 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部状态</SelectItem>
                    <SelectItem value="active">在职</SelectItem>
                    <SelectItem value="inactive">已停用</SelectItem>
                  </SelectContent>
                </Select>
                {selectedDeptId !== "all" && (
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                    <Checkbox
                      checked={includeChildren}
                      onCheckedChange={(checked) => setIncludeChildren(Boolean(checked))}
                    />
                    包含下级部门
                  </label>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMemberSearch("");
                    setStatusFilter("all");
                    setSelectedDeptId("all");
                  }}
                >
                  清除
                </Button>
              </FilterBar>
              <DataTable
                data={visibleMembers}
                columns={memberColumns}
                getRowId={getMemberRowId}
                storageKey="fde.ui.org-members-columns.v1"
                pageSize={10}
                onClearFilters={() => {
                  setMemberSearch("");
                  setStatusFilter("all");
                  setSelectedDeptId("all");
                }}
              />
            </section>
          </div>
        </TabsContent>

        <TabsContent value="positions">
          <section className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-[0_3px_8px_#192d4b03]">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="text-xs text-muted-foreground">
                全组织共用职位库，已有在任成员的职位仅可停用不可删除。
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setPositionError("");
                  setPositionDialog({
                    mode: "new",
                    name: "",
                    code: "",
                    description: "",
                    status: "active",
                  });
                }}
              >
                <Plus className="size-3.5" />
                新增职位
              </Button>
            </div>
            <DataTable
              data={positions}
              columns={positionColumns}
              getRowId={getPositionRowId}
              storageKey="fde.ui.org-positions-columns.v1"
              pageSize={10}
            />
          </section>
        </TabsContent>
      </Tabs>

      {/* 部门弹窗 */}
      <Dialog
        open={deptDialog !== null}
        onOpenChange={(open) => {
          if (!open) setDeptDialog(null);
        }}
      >
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{deptDialog?.mode === "edit" ? "编辑部门" : "新增部门"}</DialogTitle>
            <DialogDescription>设置部门名称与上级归属。</DialogDescription>
          </DialogHeader>
          {deptDialog && (
            <>
              <DialogBody>
                <div className="space-y-1.5">
                  <Label htmlFor="dept-name">部门名称</Label>
                  <Input
                    id="dept-name"
                    value={deptDialog.name}
                    onChange={(event) => setDeptDialog({ ...deptDialog, name: event.target.value })}
                    placeholder="例如：华东交付部"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>上级部门</Label>
                  <Cascader
                    options={cascaderOptions}
                    value={deptDialog.parentId ?? ""}
                    onValueChange={(next) =>
                      setDeptDialog({ ...deptDialog, parentId: next || null })
                    }
                    placeholder="留空为一级部门"
                  />
                </div>
              </DialogBody>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDeptDialog(null)}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={deptDialog.name.trim().length < 2}
                  onClick={() => {
                    if (deptDialog.mode === "edit" && deptDialog.id) {
                      if (deptDialog.parentId === deptDialog.id) {
                        showNotice("上级部门不能选择自身。", true);
                        return;
                      }
                      setDepartments((prev) =>
                        prev.map((d) =>
                          d.id === deptDialog.id
                            ? { ...d, name: deptDialog.name.trim(), parentId: deptDialog.parentId }
                            : d,
                        ),
                      );
                      showNotice("部门已更新。");
                    } else {
                      const created: DepartmentNode = {
                        id: `dept-${crypto.randomUUID().slice(0, 6)}`,
                        name: deptDialog.name.trim(),
                        parentId: deptDialog.parentId,
                        order: (departments.length + 1) * 10,
                      };
                      setDepartments((prev) => [...prev, created]);
                      if (created.parentId && !expandedDepts.includes(created.parentId)) {
                        setExpandedDepts((prev) => [...prev, created.parentId!]);
                      }
                      showNotice(`已新增部门「${created.name}」。`);
                    }
                    setDeptDialog(null);
                  }}
                >
                  保存
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* 成员弹窗 */}
      <Dialog
        open={memberDialog !== null}
        onOpenChange={(open) => {
          if (!open) guardClose(() => setMemberDialog(null));
        }}
      >
        <DialogContent size="lg" preventOutsideClose={memberDirty}>
          <DialogHeader>
            <DialogTitle>{memberDialog?.mode === "edit" ? "编辑成员" : "新增成员"}</DialogTitle>
            <DialogDescription>
              支持设置主部门、兼任部门、职位、负责人与直属上级。
            </DialogDescription>
          </DialogHeader>
          {memberDialog && (
            <>
              <DialogBody>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="org-member-name">姓名*</Label>
                    <Input
                      id="org-member-name"
                      value={memberDialog.name}
                      onChange={(event) => {
                        setMemberDirty(true);
                        setMemberDialog({ ...memberDialog, name: event.target.value });
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="org-member-phone">联系电话*</Label>
                    <Input
                      id="org-member-phone"
                      value={memberDialog.phone}
                      onChange={(event) => {
                        setMemberDirty(true);
                        setMemberDialog({ ...memberDialog, phone: event.target.value });
                      }}
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="org-member-email">邮箱*</Label>
                    <Input
                      id="org-member-email"
                      type="email"
                      value={memberDialog.email}
                      onChange={(event) => {
                        setMemberDirty(true);
                        setMemberDialog({ ...memberDialog, email: event.target.value });
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="org-member-manager">直属上级</Label>
                    <Select
                      value={memberDialog.directManagerId ?? "__none__"}
                      onValueChange={(v) => {
                        setMemberDirty(true);
                        setMemberDialog({
                          ...memberDialog,
                          directManagerId: v === "__none__" ? null : v,
                        });
                      }}
                    >
                      <SelectTrigger id="org-member-manager" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">无直属上级</SelectItem>
                        {members
                          .filter((m) => m.id !== memberDialog.id)
                          .map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="org-member-status">账号状态</Label>
                    <Select
                      value={memberDialog.status}
                      onValueChange={(v) => {
                        if (v === "active" || v === "inactive") {
                          setMemberDirty(true);
                          setMemberDialog({ ...memberDialog, status: v });
                        }
                      }}
                    >
                      <SelectTrigger id="org-member-status" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">在职</SelectItem>
                        <SelectItem value="inactive">已停用</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2 border-t pt-4">
                  <div className="flex items-center justify-between">
                    <Label>部门任职（恰好一个主部门，可兼任多部门）</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        const used = new Set(memberDialog.memberships.map((m) => m.departmentId));
                        const candidate = departments.find((d) => !used.has(d.id));
                        if (!candidate) return;
                        setMemberDirty(true);
                        setMemberDialog({
                          ...memberDialog,
                          memberships: [
                            ...memberDialog.memberships,
                            {
                              departmentId: candidate.id,
                              positionId: null,
                              isPrimary: false,
                              isHead: false,
                            },
                          ],
                        });
                      }}
                    >
                      <Plus className="size-3" />
                      添加兼任部门
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {memberDialog.memberships.map((ms, idx) => (
                      <div
                        key={`${ms.departmentId}-${idx}`}
                        className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-2.5"
                      >
                        <div className="min-w-36 flex-1">
                          <Cascader
                            options={cascaderOptions}
                            value={ms.departmentId}
                            label="任职部门"
                            onValueChange={(nextDeptId) => {
                              if (!nextDeptId) return;
                              setMemberDirty(true);
                              const nextList = memberDialog.memberships.map((item, i) =>
                                i === idx ? { ...item, departmentId: nextDeptId } : item,
                              );
                              setMemberDialog({ ...memberDialog, memberships: nextList });
                            }}
                          />
                        </div>
                        <Select
                          value={ms.positionId ?? "__none__"}
                          onValueChange={(v) => {
                            setMemberDirty(true);
                            const nextList = memberDialog.memberships.map((item, i) =>
                              i === idx
                                ? { ...item, positionId: v === "__none__" ? null : v }
                                : item,
                            );
                            setMemberDialog({ ...memberDialog, memberships: nextList });
                          }}
                        >
                          <SelectTrigger className="h-9 w-32 text-xs">
                            <SelectValue placeholder="职位" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">未设职位</SelectItem>
                            {positions
                              .filter((p) => p.status === "active" || p.id === ms.positionId)
                              .map((p) => (
                                <SelectItem key={p.id} value={p.id}>
                                  {p.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <label className="flex cursor-pointer items-center gap-1 text-xs">
                          <Checkbox
                            checked={ms.isPrimary}
                            onCheckedChange={() => {
                              setMemberDirty(true);
                              setMemberDialog({
                                ...memberDialog,
                                memberships: memberDialog.memberships.map((item, i) => ({
                                  ...item,
                                  isPrimary: i === idx,
                                })),
                              });
                            }}
                          />
                          主部门
                        </label>
                        <label className="flex cursor-pointer items-center gap-1 text-xs">
                          <Checkbox
                            checked={ms.isHead}
                            onCheckedChange={(checked) => {
                              setMemberDirty(true);
                              setMemberDialog({
                                ...memberDialog,
                                memberships: memberDialog.memberships.map((item, i) =>
                                  i === idx ? { ...item, isHead: Boolean(checked) } : item,
                                ),
                              });
                            }}
                          />
                          负责人
                        </label>
                        {memberDialog.memberships.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="移除任职"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() => {
                              setMemberDirty(true);
                              const remaining = memberDialog.memberships.filter(
                                (_, i) => i !== idx,
                              );
                              setMemberDialog({
                                ...memberDialog,
                                memberships: normalizeMemberships(remaining),
                              });
                            }}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {memberError && (
                  <p role="alert" className="text-xs text-destructive">
                    {memberError}
                  </p>
                )}
              </DialogBody>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => guardClose(() => setMemberDialog(null))}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const targetId =
                      memberDialog.mode === "edit" && memberDialog.id
                        ? memberDialog.id
                        : `CT-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
                    if (wouldCreateManagerCycle(members, targetId, memberDialog.directManagerId)) {
                      setMemberError("直属上级设置会导致循环汇报链路，请重新选择。");
                      return;
                    }
                    const payload = {
                      id: targetId,
                      name: memberDialog.name,
                      email: memberDialog.email,
                      phone: memberDialog.phone,
                      status: memberDialog.status,
                      directManagerId: memberDialog.directManagerId,
                      memberships: normalizeMemberships(memberDialog.memberships),
                      updatedAt: new Date().toISOString(),
                    };
                    const parsed = orgMemberSchema.safeParse(payload);
                    if (!parsed.success) {
                      setMemberError(parsed.error.issues[0]?.message ?? "成员信息校验失败");
                      return;
                    }
                    setMembers((prev) =>
                      memberDialog.mode === "edit"
                        ? prev.map((m) => (m.id === parsed.data.id ? parsed.data : m))
                        : [parsed.data, ...prev],
                    );
                    setMemberDirty(false);
                    setMemberDialog(null);
                    showNotice(
                      memberDialog.mode === "edit"
                        ? `成员「${parsed.data.name}」已更新。`
                        : `已新增成员「${parsed.data.name}」。`,
                    );
                  }}
                >
                  保存成员
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* 职位弹窗 */}
      <Dialog
        open={positionDialog !== null}
        onOpenChange={(open) => {
          if (!open) setPositionDialog(null);
        }}
      >
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{positionDialog?.mode === "edit" ? "编辑职位" : "新增职位"}</DialogTitle>
            <DialogDescription>维护全组织共用的标准职位信息。</DialogDescription>
          </DialogHeader>
          {positionDialog && (
            <>
              <DialogBody>
                <div className="space-y-2">
                  <Label htmlFor="pos-name">职位名称</Label>
                  <Input
                    id="pos-name"
                    value={positionDialog.name}
                    onChange={(e) => setPositionDialog({ ...positionDialog, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pos-code">职位编码</Label>
                  <Input
                    id="pos-code"
                    value={positionDialog.code}
                    onChange={(e) => setPositionDialog({ ...positionDialog, code: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pos-desc">职责说明</Label>
                  <Input
                    id="pos-desc"
                    value={positionDialog.description}
                    onChange={(e) =>
                      setPositionDialog({ ...positionDialog, description: e.target.value })
                    }
                  />
                </div>
                {positionError && (
                  <p role="alert" className="text-xs text-destructive">
                    {positionError}
                  </p>
                )}
              </DialogBody>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPositionDialog(null)}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const parsed = positionSchema.safeParse({
                      id:
                        positionDialog.mode === "edit" && positionDialog.id
                          ? positionDialog.id
                          : `pos-${crypto.randomUUID().slice(0, 6)}`,
                      name: positionDialog.name,
                      code: positionDialog.code,
                      description: positionDialog.description,
                      status: positionDialog.status,
                    });
                    if (!parsed.success) {
                      setPositionError(parsed.error.issues[0]?.message ?? "职位信息无效");
                      return;
                    }
                    setPositions((prev) =>
                      positionDialog.mode === "edit"
                        ? prev.map((p) => (p.id === parsed.data.id ? parsed.data : p))
                        : [...prev, parsed.data],
                    );
                    setPositionDialog(null);
                    showNotice("职位已保存。");
                  }}
                >
                  保存
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* CSV 批量导入预校验弹窗 */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>批量导入成员</DialogTitle>
            <DialogDescription>
              上传或粘贴 CSV 内容，系统将整表预校验部门、职位与邮箱重复情况。
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={(event: ChangeEvent<HTMLInputElement>) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  file
                    .text()
                    .then(setImportCsv)
                    .catch(() => showNotice("文件读取失败", true));
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="size-3.5" />
                上传 CSV 文件
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleDownloadTemplate}>
                <Download className="size-3.5" />
                下载模板
              </Button>
            </div>
            <textarea
              aria-label="CSV 导入内容"
              value={importCsv}
              onChange={(event) => setImportCsv(event.target.value)}
              placeholder={
                "姓名,邮箱,联系电话,部门,职位,是否负责人\n宋明远,song@example.com,138-0013-9000,交付一组,实施顾问,否"
              }
              className="min-h-28 w-full rounded-lg border border-input bg-background p-3 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
            {importPreview.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  预校验结果：共 {importPreview.length} 行 · 可导入{" "}
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    {importPreview.filter((r) => !r.error).length}
                  </span>{" "}
                  行 · 异常{" "}
                  <span className="font-semibold text-destructive">
                    {importPreview.filter((r) => r.error).length}
                  </span>{" "}
                  行
                </p>
                <div className="max-h-52 overflow-auto rounded-lg border">
                  <table className="w-full text-xs">
                    <thead className="border-b bg-muted/60 text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-left">行</th>
                        <th className="px-3 py-2 text-left">姓名</th>
                        <th className="px-3 py-2 text-left">邮箱</th>
                        <th className="px-3 py-2 text-left">部门</th>
                        <th className="px-3 py-2 text-left">校验状态</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {importPreview.map((row) => (
                        <tr key={row.line}>
                          <td className="px-3 py-2 tabular-nums">{row.line}</td>
                          <td className="px-3 py-2">{row.name}</td>
                          <td className="px-3 py-2">{row.email}</td>
                          <td className="px-3 py-2">{row.departmentName}</td>
                          <td className="px-3 py-2">
                            {row.error ? (
                              <span className="text-destructive">{row.error}</span>
                            ) : (
                              <span className="text-emerald-700 dark:text-emerald-300">通过</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setImportOpen(false)}>
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={importPreview.filter((r) => !r.error).length === 0}
              onClick={handleConfirmImport}
            >
              导入有效行（{importPreview.filter((r) => !r.error).length}）
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmLeaveDialog open={confirmOpen} onCancel={cancelDiscard} onConfirm={confirmDiscard} />
    </PageContainer>
  );
}
