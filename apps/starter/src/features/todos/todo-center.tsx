"use client";

import { useCallback, useMemo, useState } from "react";
import { ArrowRightLeft, RotateCcw, Search, UserCheck } from "lucide-react";
import { ApprovalActionBar, ApprovalTimeline } from "@fde/ui/components/approval-block";
import { Badge } from "@fde/ui/components/badge";
import { Button } from "@fde/ui/components/button";
import { Checkbox } from "@fde/ui/components/checkbox";
import { CommentThread } from "@fde/ui/components/comment-thread";
import type { CommentItem } from "@fde/ui/components/comment-thread";
import { DataTable } from "@fde/ui/components/data-table";
import type { ColumnDef, DataTableColumnMeta } from "@fde/ui/components/data-table";
import { DateRangePicker } from "@fde/ui/components/date-picker";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import { DescriptionList, DetailSection } from "@fde/ui/components/detail-section";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@fde/ui/components/dialog";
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
import { Separator } from "@fde/ui/components/separator";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@fde/ui/components/sheet";
import { StatusPill } from "@fde/ui/components/status-pill";
import { Tabs, TabsList, TabsTrigger } from "@fde/ui/components/tabs";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { useSetup } from "@/core/setup/setup-provider";
import { useCurrentUser } from "@/core/user/user-provider";
import {
  APPROVAL_MODE_LABELS,
  TODO_CANDIDATE_USERS,
  TODO_DELEGATIONS_STORAGE_KEY,
  TODO_STATUS_META,
  TODO_TASKS_STORAGE_KEY,
  batchHandoverTasks,
  countTodoBoxes,
  decideTodoTask,
  filterTodoTasks,
  formatTodoAmount,
  initialDelegationRules,
  initialTodoTasks,
  parseDelegationRules,
  parseTodoTasks,
  withdrawTodoTask,
} from "./todos-domain";
import type { TodoBox, TodoTask } from "./todos-domain";

const BOX_TABS: ReadonlyArray<{ id: TodoBox; label: string }> = [
  { id: "pending", label: "待我审批" },
  { id: "initiated", label: "我发起的" },
  { id: "done", label: "已办结" },
  { id: "cc", label: "抄送我的" },
];

const getRowId = (row: TodoTask) => row.id;
const EMPTY_TASKS: TodoTask[] = [];
const EMPTY_DELEGATIONS: ReturnType<typeof parseDelegationRules> = [];

export function TodoCenter() {
  const { profile } = useCurrentUser();
  const { isDemo } = useSetup();
  const currentUser = profile.name;

  const [tasks, setTasks] = useStoredValue(
    TODO_TASKS_STORAGE_KEY,
    isDemo ? initialTodoTasks : EMPTY_TASKS,
    parseTodoTasks,
  );
  const [delegations, setDelegations] = useStoredValue(
    TODO_DELEGATIONS_STORAGE_KEY,
    isDemo ? initialDelegationRules : EMPTY_DELEGATIONS,
    parseDelegationRules,
  );

  const [box, setBox] = useState<TodoBox>("pending");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  // 委托代理弹窗
  const [delegateOpen, setDelegateOpen] = useState(false);
  const [delegateTo, setDelegateTo] = useState("陈一诺");
  const [delegateFrom, setDelegateFrom] = useState("2026-12-28");
  const [delegateEnd, setDelegateEnd] = useState("2026-12-31");
  const [delegateScope, setDelegateScope] = useState("交付审核、发布审批");

  // 批量交接弹窗
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [handoverTarget, setHandoverTarget] = useState("周予安");
  const [handoverIds, setHandoverIds] = useState<string[]>([]);

  const counts = useMemo(() => countTodoBoxes(tasks, currentUser), [tasks, currentUser]);

  const visibleTasks = useMemo(
    () => filterTodoTasks(tasks, { box, currentUser, search, from, to }),
    [tasks, box, currentUser, search, from, to],
  );

  const pendingHandoverCandidates = useMemo(
    () => tasks.filter((t) => t.status === "pending" && t.assignee === currentUser),
    [tasks, currentUser],
  );

  const activeTask = useMemo(
    () => tasks.find((t) => t.id === selectedId) ?? null,
    [tasks, selectedId],
  );

  const handleDecision = (decision: "approved" | "rejected", comment: string) => {
    if (!activeTask) return;
    const now = new Date().toISOString();
    setTasks((prev) => decideTodoTask(prev, activeTask.id, decision, comment, currentUser, now));
    setNotice(`任务 ${activeTask.id} 已${decision === "approved" ? "审批通过" : "退回"}。`);
  };

  const handleWithdraw = useCallback(
    (taskId: string) => {
      const now = new Date().toISOString();
      setTasks((prev) => withdrawTodoTask(prev, taskId, now));
      setNotice(`任务 ${taskId} 已撤回。`);
    },
    [setTasks],
  );

  const handleAddComment = (payload: { content: string; replyTo?: CommentItem }) => {
    if (!activeTask) return;
    const now = new Date().toISOString();
    const newComment: CommentItem = {
      id: `TDC-${Date.now()}`,
      author: currentUser,
      authorRole: profile.title,
      content: payload.content,
      createdAt: now,
      replyToId: payload.replyTo?.id,
      replyToAuthor: payload.replyTo?.author,
    };
    setTasks((prev) =>
      prev.map((task) =>
        task.id === activeTask.id ? { ...task, comments: [...task.comments, newComment] } : task,
      ),
    );
  };

  const handleSaveDelegation = () => {
    if (!delegateTo || !delegateFrom || !delegateEnd) return;
    const nextRule = {
      id: `DG-${Date.now().toString().slice(-4)}`,
      fromUser: currentUser,
      toUser: delegateTo,
      startDate: delegateFrom,
      endDate: delegateEnd,
      scope: delegateScope.trim() || "全部审批类型",
      enabled: true,
    };
    setDelegations((prev) => [nextRule, ...prev]);
    setDelegateOpen(false);
    setNotice(`已启用委托代理：${delegateFrom} 至 ${delegateEnd} 由 ${delegateTo} 代审。`);
  };

  const handleConfirmHandover = () => {
    if (handoverIds.length === 0 || !handoverTarget) return;
    const now = new Date().toISOString();
    setTasks((prev) => batchHandoverTasks(prev, handoverIds, handoverTarget, currentUser, now));
    setNotice(`已将 ${handoverIds.length} 条在途任务交接给 ${handoverTarget}。`);
    setHandoverIds([]);
    setHandoverOpen(false);
  };

  const columns = useMemo<ColumnDef<TodoTask>[]>(
    () => [
      {
        id: "title",
        accessorKey: "title",
        header: "待办事项 / 关联单据",
        size: 280,
        cell: ({ row }) => (
          <div className="min-w-0">
            <button
              type="button"
              className="block max-w-full truncate text-left font-medium hover:text-primary hover:underline"
              onClick={() => setSelectedId(row.original.id)}
            >
              {row.original.title}
            </button>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>{row.original.id}</span>
              <span>·</span>
              <span>{row.original.bizType}</span>
              <span>·</span>
              <span>{row.original.refId}</span>
            </p>
          </div>
        ),
      },
      {
        id: "approvalMode",
        accessorKey: "approvalMode",
        header: "审批方式",
        size: 100,
        cell: ({ row }) => (
          <Badge variant="outline" className="font-normal">
            {APPROVAL_MODE_LABELS[row.original.approvalMode]}
          </Badge>
        ),
      },
      {
        id: "status",
        accessorKey: "status",
        header: "状态",
        size: 105,
        cell: ({ row }) => (
          <StatusPill tone={TODO_STATUS_META[row.original.status].tone}>
            {TODO_STATUS_META[row.original.status].label}
          </StatusPill>
        ),
      },
      {
        id: "applicant",
        accessorKey: "applicant",
        header: "发起人",
        size: 120,
        cell: ({ row }) => (
          <div>
            <p className="text-xs font-medium">{row.original.applicant}</p>
            <p className="text-[11px] text-muted-foreground">{row.original.applicantDept}</p>
          </div>
        ),
      },
      {
        id: "amountCents",
        accessorKey: "amountCents",
        header: "金额",
        size: 130,
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-medium tabular-nums">
            {formatTodoAmount(row.original.amountCents)}
          </span>
        ),
      },
      {
        id: "dueDate",
        accessorKey: "dueDate",
        header: "截止日期",
        size: 115,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
            {row.original.dueDate}
          </span>
        ),
      },
      {
        id: "actions",
        header: "操作",
        size: 120,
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
              className="text-primary"
              aria-label={`处理 ${row.original.id}`}
              onClick={() => setSelectedId(row.original.id)}
            >
              查看
            </Button>
            {box === "initiated" && row.original.status === "pending" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`撤回 ${row.original.id}`}
                onClick={() => handleWithdraw(row.original.id)}
              >
                撤回
              </Button>
            )}
          </div>
        ),
      },
    ],
    [box, handleWithdraw],
  );

  return (
    <PageContainer>
      <PageHeader
        title="待办中心"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setHandoverIds(pendingHandoverCandidates.map((t) => t.id));
                setHandoverOpen(true);
              }}
            >
              <ArrowRightLeft className="size-3.5" />
              批量交接
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setDelegateOpen(true)}>
              <UserCheck className="size-3.5" />
              委托代理
            </Button>
            {isDemo && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setTasks(initialTodoTasks);
                  setNotice("待办列表已重置为初始状态。");
                }}
              >
                <RotateCcw className="size-3.5" />
                重置
              </Button>
            )}
          </>
        }
      />

      {delegations.some((d) => d.enabled) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs">
          <span className="text-foreground">
            已启用代理规则：
            {delegations
              .filter((d) => d.enabled)
              .map((d) => `${d.startDate} 至 ${d.endDate} 委托「${d.toUser}」（${d.scope}）`)
              .join("；")}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => setDelegateOpen(true)}
          >
            管理规则
          </Button>
        </div>
      )}

      <section
        className="overflow-hidden rounded-xl border bg-card shadow-xs"
        aria-label="审批任务列表"
      >
        <div className="border-b px-3 pt-2">
          <Tabs value={box} onValueChange={(v) => setBox(v as TodoBox)}>
            <TabsList className="h-8 bg-transparent p-0">
              {BOX_TABS.map((item) => (
                <TabsTrigger
                  key={item.id}
                  value={item.id}
                  className="gap-1.5 rounded-none border-b-2 border-transparent px-2.5 pb-2 text-[13px] data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                >
                  {item.label}
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] leading-none tabular-nums">
                    {counts[item.id]}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {notice && (
          <p
            role="status"
            className="border-b bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground"
          >
            {notice}
          </p>
        )}

        <DataTable
          data={visibleTasks}
          columns={columns}
          getRowId={getRowId}
          storageKey="fde.ui.todos-columns.v1"
          pageSize={10}
          onClearFilters={() => {
            setSearch("");
            setFrom("");
            setTo("");
          }}
          toolbarLeading={
            <>
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
                <Input
                  aria-label="搜索待办任务"
                  placeholder="搜索标题、单号、发起人…"
                  className="h-8 pl-8 text-xs"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <DateRangePicker
                label="发起日期"
                from={from}
                to={to}
                referenceDate="2026-12-20"
                onChange={(next) => {
                  setFrom(next.from);
                  setTo(next.to);
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs"
                onClick={() => {
                  setSearch("");
                  setFrom("");
                  setTo("");
                }}
              >
                清除
              </Button>
            </>
          }
        />
      </section>

      <Sheet
        open={Boolean(activeTask)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <SheetContent size="lg">
          <SheetHeader>
            <SheetTitle>{activeTask?.title}</SheetTitle>
            <SheetDescription>
              {activeTask
                ? `${activeTask.id} · ${activeTask.bizType} · ${APPROVAL_MODE_LABELS[activeTask.approvalMode]}`
                : ""}
            </SheetDescription>
          </SheetHeader>
          {activeTask && (
            <SheetBody>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusPill tone={TODO_STATUS_META[activeTask.status].tone}>
                    {TODO_STATUS_META[activeTask.status].label}
                  </StatusPill>
                  <Badge variant="outline" className="font-normal">
                    {APPROVAL_MODE_LABELS[activeTask.approvalMode]}
                  </Badge>
                </div>
                {activeTask.applicant === currentUser && activeTask.status === "pending" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleWithdraw(activeTask.id)}
                  >
                    撤回申请
                  </Button>
                )}
              </div>

              <DetailSection title="申请摘要">
                <DescriptionList
                  columns={2}
                  items={[
                    {
                      id: "applicant",
                      label: "发起人",
                      value: `${activeTask.applicant}（${activeTask.applicantDept}）`,
                    },
                    { id: "assignee", label: "当前处理人", value: activeTask.assignee },
                    {
                      id: "amount",
                      label: "涉及金额",
                      value: formatTodoAmount(activeTask.amountCents),
                    },
                    { id: "due", label: "截止日期", value: activeTask.dueDate },
                    {
                      id: "createdAt",
                      label: "发起时间",
                      value: <DateTimeText value={activeTask.createdAt} />,
                    },
                    {
                      id: "cc",
                      label: "抄送人",
                      value: activeTask.ccUsers.join("、") || "无",
                    },
                    { id: "summary", label: "事项说明", value: activeTask.summary, span: "full" },
                  ]}
                />
              </DetailSection>

              <Separator />

              <DetailSection title="审批流程">
                <ApprovalTimeline steps={activeTask.steps} />
                {activeTask.status === "pending" && activeTask.assignee === currentUser && (
                  <ApprovalActionBar
                    status="pending"
                    commentId={`todo-comment-${activeTask.id}`}
                    onDecision={handleDecision}
                  />
                )}
              </DetailSection>

              <Separator />

              <DetailSection title="协作评论">
                <CommentThread
                  comments={activeTask.comments}
                  currentAuthor={currentUser}
                  mentionSuggestions={TODO_CANDIDATE_USERS}
                  inputId={`todo-thread-${activeTask.id}`}
                  onSubmit={handleAddComment}
                />
              </DetailSection>
            </SheetBody>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={delegateOpen} onOpenChange={setDelegateOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>委托代理设置</DialogTitle>
            <DialogDescription>
              在指定时间段内，将您的待办审批自动转发给代理人处理。
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="space-y-1.5">
              <Label htmlFor="delegate-to">受托人</Label>
              <Select value={delegateTo} onValueChange={setDelegateTo}>
                <SelectTrigger id="delegate-to">
                  <SelectValue placeholder="选择受托人" />
                </SelectTrigger>
                <SelectContent>
                  {TODO_CANDIDATE_USERS.filter((u) => u !== currentUser).map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>生效日期范围</Label>
              <DateRangePicker
                label="委托日期"
                from={delegateFrom}
                to={delegateEnd}
                referenceDate="2026-12-20"
                onChange={(next) => {
                  setDelegateFrom(next.from);
                  setDelegateEnd(next.to);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="delegate-scope">委托范围</Label>
              <Input
                id="delegate-scope"
                value={delegateScope}
                onChange={(e) => setDelegateScope(e.target.value)}
                placeholder="例如：交付审核、预算审批"
              />
            </div>
            {delegations.length > 0 && (
              <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
                <p className="text-xs font-medium text-muted-foreground">已有规则</p>
                {delegations.map((rule) => (
                  <div key={rule.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate">
                      {rule.startDate} ~ {rule.endDate} → {rule.toUser}（{rule.scope}）
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-xs"
                      onClick={() =>
                        setDelegations((prev) =>
                          prev.map((item) =>
                            item.id === rule.id ? { ...item, enabled: !item.enabled } : item,
                          ),
                        )
                      }
                    >
                      {rule.enabled ? "停用" : "启用"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDelegateOpen(false)}
            >
              取消
            </Button>
            <Button type="button" size="sm" onClick={handleSaveDelegation}>
              保存并启用
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={handoverOpen} onOpenChange={setHandoverOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>在途任务批量交接</DialogTitle>
            <DialogDescription>将当前名下的待处理审批任务一键移交给指定接收人。</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="space-y-1.5">
              <Label htmlFor="handover-target">接收人</Label>
              <Select value={handoverTarget} onValueChange={setHandoverTarget}>
                <SelectTrigger id="handover-target">
                  <SelectValue placeholder="选择接收人" />
                </SelectTrigger>
                <SelectContent>
                  {TODO_CANDIDATE_USERS.filter((u) => u !== currentUser).map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>选择要交接的待办（{handoverIds.length} 条）</Label>
              {pendingHandoverCandidates.length === 0 ? (
                <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                  当前没有在途待办任务可交接。
                </p>
              ) : (
                <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-lg border p-2">
                  {pendingHandoverCandidates.map((task) => {
                    const checked = handoverIds.includes(task.id);
                    return (
                      <label
                        key={task.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-muted/60"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() =>
                            setHandoverIds((prev) =>
                              prev.includes(task.id)
                                ? prev.filter((id) => id !== task.id)
                                : [...prev, task.id],
                            )
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{task.title}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {task.id} · 截止 {task.dueDate}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setHandoverOpen(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={handoverIds.length === 0}
              onClick={handleConfirmHandover}
            >
              确认交接（{handoverIds.length}）
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
