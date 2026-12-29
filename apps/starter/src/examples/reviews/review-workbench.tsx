"use client";

import { useCallback, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Columns3,
  List,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { FilterPopover } from "@fde/ui/components/advanced-inputs";
import { Button } from "@fde/ui/components/button";
import { ConfirmLeaveDialog, useDirtyConfirm } from "@fde/ui/components/confirm-leave-dialog";
import { DateRangePicker } from "@fde/ui/components/date-picker";
import { Input } from "@fde/ui/components/input";
import { KanbanBoard } from "@fde/ui/components/kanban-board";
import type { KanbanColumnDef } from "@fde/ui/components/kanban-board";
import { PageContainer } from "@fde/ui/components/page-container";
import { PageHeader } from "@fde/ui/components/page-header";
import { FilterBar } from "@fde/ui/components/filter-bar";
import { DataTable } from "@fde/ui/components/data-table";
import type { ColumnDef, DataTableColumnMeta } from "@fde/ui/components/data-table";
import { StatusPill } from "@fde/ui/components/status-pill";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import { AsyncState } from "@fde/ui/components/async-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@fde/ui/components/dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@fde/ui/components/select";
import { applyFilterRules } from "@fde/ui/lib/filter-rules";
import type { FilterFieldDef, FilterRule } from "@fde/ui/lib/filter-rules";
import { useListUrlState } from "@fde/ui/lib/use-list-url-state";
import { useUrlOverlay } from "@fde/ui/lib/use-url-overlay";
import { cn } from "@fde/ui/lib/utils";
import { ExtensionSlot } from "@/core/extensions/extension-runtime";
import "./slots";
import { useSetup } from "@/core/setup/setup-provider";
import { useAppTheme } from "@/core/theme/theme-provider";
import { filterReviews, formatAmount, statuses } from "./domain";
import type { Review, ReviewFilters, ReviewInput, ReviewStatus } from "./domain";
import { ReviewDetailSheet } from "./review-detail-sheet";
import { ReviewForm } from "./review-form";
import { ReviewMetrics } from "./review-metrics";
import type { ReviewSummary } from "./review-metrics";
import { useReviews } from "./use-reviews";

type Editor = { mode: "new" } | { mode: "edit"; record: Review };
type Preview = "data" | "loading" | "error" | "forbidden";
type ViewMode = "table" | "kanban";
const getRowId = (row: Review) => row.id;

const REVIEW_KANBAN_COLUMNS: readonly KanbanColumnDef<ReviewStatus>[] = [
  { id: "pending", title: "待审核", dotClass: "bg-amber-500", description: "等待交付复核或审批" },
  { id: "approved", title: "已通过", dotClass: "bg-emerald-500", description: "已完成验收归档" },
  { id: "rejected", title: "已退回", dotClass: "bg-rose-500", description: "待补充材料后重新提交" },
];

const REVIEW_FILTER_FIELDS: FilterFieldDef[] = [
  { id: "customer", label: "客户名称", type: "text" },
  { id: "subject", label: "审核事项", type: "text" },
  { id: "owner", label: "负责人", type: "text" },
  { id: "note", label: "备注", type: "text" },
  { id: "amountYuan", label: "金额（元）", type: "number" },
];

export function ReviewWorkbench() {
  const { records, saveReview, updateReviewStatus, resetReviews } = useReviews();
  const { isDemo } = useSetup();
  const { density, setDensity } = useAppTheme();
  const detailOverlay = useUrlOverlay("detail");
  const editorOverlay = useUrlOverlay("editor");
  const listUrl = useListUrlState({ status: "all", pageSize: 6 });
  const [filterRules, setFilterRules] = useState<FilterRule[]>([]);
  const [filterLogic, setFilterLogic] = useState<"and" | "or">("and");
  const [preview, setPreview] = useState<Preview>("data");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [resetOpen, setResetOpen] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const { confirmOpen, guardClose, cancelDiscard, confirmDiscard } = useDirtyConfirm(formDirty);

  const filters = useMemo<ReviewFilters>(
    () => ({
      search: listUrl.state.q,
      status:
        listUrl.state.status === "pending" ||
        listUrl.state.status === "approved" ||
        listUrl.state.status === "rejected"
          ? listUrl.state.status
          : "all",
      from: listUrl.state.from,
      to: listUrl.state.to,
    }),
    [listUrl.state.q, listUrl.state.status, listUrl.state.from, listUrl.state.to],
  );

  const sorting = useMemo(
    () =>
      listUrl.state.sort && listUrl.state.order
        ? [{ id: listUrl.state.sort, desc: listUrl.state.order === "desc" }]
        : [],
    [listUrl.state.sort, listUrl.state.order],
  );

  const pagination = useMemo(
    () => ({
      pageIndex: Math.max(0, listUrl.state.page - 1),
      pageSize: listUrl.state.pageSize,
    }),
    [listUrl.state.page, listUrl.state.pageSize],
  );

  const summary = useMemo<ReviewSummary>(() => {
    const next: ReviewSummary = {
      total: records.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      totalAmountCents: 0,
    };
    for (const item of records) {
      next[item.status] += 1;
      next.totalAmountCents += item.amountCents;
    }
    return next;
  }, [records]);

  const visible = useMemo(() => {
    const base = filterReviews(records, filters);
    if (filterRules.length === 0) return base;
    return applyFilterRules(
      base,
      filterRules,
      (row, field) => {
        if (field === "amountYuan") return row.amountCents / 100;
        return row[field as keyof Review] as string | number | null | undefined;
      },
      filterLogic,
    );
  }, [records, filters, filterRules, filterLogic]);

  const detail = useMemo(
    () => records.find((record) => record.id === detailOverlay.value),
    [records, detailOverlay.value],
  );
  const editor = useMemo<Editor | null>(() => {
    const key = editorOverlay.value;
    if (!key) return null;
    if (key === "new") return { mode: "new" };
    const record = records.find((item) => item.id === key);
    return record ? { mode: "edit", record } : null;
  }, [editorOverlay.value, records]);

  const setFilter = <K extends keyof ReviewFilters>(key: K, value: ReviewFilters[K]) => {
    if (key === "search") listUrl.update({ q: value, page: 1 });
    else if (key === "status") listUrl.update({ status: value, page: 1 });
    else if (key === "from") listUrl.update({ from: value, page: 1 });
    else if (key === "to") listUrl.update({ to: value, page: 1 });
  };
  const clearFilters = () => {
    setFilterRules([]);
    listUrl.update({ q: "", status: "all", from: "", to: "", page: 1 });
  };

  const showNotice = useCallback((message: string, isError = false) => {
    setNoticeError(isError);
    setNotice(message);
  }, []);

  const openDetail = useCallback((id: string) => detailOverlay.open(id), [detailOverlay]);
  const openEditor = useCallback(
    (target: "new" | string, replace = false) => editorOverlay.open(target, { replace }),
    [editorOverlay],
  );
  const closeEditorImmediate = useCallback(() => {
    setFormDirty(false);
    editorOverlay.close();
  }, [editorOverlay]);
  const requestCloseEditor = useCallback(
    () => guardClose(closeEditorImmediate),
    [guardClose, closeEditorImmediate],
  );

  const columns = useMemo<ColumnDef<Review>[]>(
    () => [
      {
        id: "customer",
        accessorKey: "customer",
        header: "客户 / 审核事项",
        size: 270,
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold",
                row.index % 3 === 0
                  ? "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300"
                  : row.index % 3 === 1
                    ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                    : "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300",
              )}
            >
              {row.original.customer.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <button
                type="button"
                className="block max-w-full truncate text-left text-[13px] font-medium leading-5 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                aria-label={`查看 ${row.original.customer}（${row.original.id}）详情`}
                onClick={() => openDetail(row.original.id)}
              >
                {row.original.customer}
              </button>
              <p
                title={row.original.subject}
                className="mt-0.5 truncate text-[11px] leading-4 text-muted-foreground"
              >
                {row.original.subject}
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "status",
        accessorKey: "status",
        header: "状态",
        size: 120,
        cell: ({ row }) => (
          <StatusPill tone={statuses[row.original.status].tone}>
            {statuses[row.original.status].label}
          </StatusPill>
        ),
      },
      {
        id: "amountCents",
        accessorKey: "amountCents",
        header: "审核金额",
        size: 145,
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-medium tabular-nums">
            {formatAmount(row.original.amountCents)}
          </span>
        ),
      },
      {
        id: "owner",
        accessorKey: "owner",
        header: "负责人",
        size: 110,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-muted-foreground">{row.original.owner}</span>
        ),
      },
      {
        id: "createdAt",
        accessorKey: "createdAt",
        header: "创建时间",
        size: 180,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            <DateTimeText value={row.original.createdAt} />
          </span>
        ),
      },
      {
        id: "actions",
        header: "操作",
        size: 100,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        meta: { fixed: "right", align: "center" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            className="text-primary"
            aria-label={`编辑 ${row.original.id}`}
            onClick={() => openEditor(row.original.id)}
          >
            编辑
            <ArrowUpRight className="size-3" />
          </Button>
        ),
      },
    ],
    [openDetail, openEditor],
  );

  const save = (input: ReviewInput) => {
    saveReview(input, editor?.mode === "edit" ? editor.record : undefined);
    closeEditorImmediate();
    showNotice("记录已保存。");
  };

  const handleStatusUpdate = useCallback(
    (record: Review, status: ReviewStatus, comment?: string) => {
      updateReviewStatus(record, status, comment);
      showNotice(`记录 ${record.id} 状态已更新为「${statuses[status].label}」。`);
    },
    [updateReviewStatus, showNotice],
  );

  const filterControls = (
    <>
      <div className="relative w-full sm:w-56">
        <Search className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
        <Input
          aria-label="搜索审核记录"
          placeholder="搜索客户、事项、编号…"
          className="h-8 pl-8 text-xs"
          value={filters.search}
          onChange={(event) => setFilter("search", event.target.value)}
        />
      </div>
      <DateRangePicker
        label="日期范围"
        from={filters.from}
        to={filters.to}
        referenceDate="2026-12-20"
        onChange={(next) => listUrl.update({ from: next.from, to: next.to, page: 1 })}
      />
      <FilterPopover
        fields={REVIEW_FILTER_FIELDS}
        rules={filterRules}
        logic={filterLogic}
        onChange={(next) => {
          setFilterRules(next);
          listUrl.update({ page: 1 });
        }}
        onLogicChange={setFilterLogic}
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 px-2 text-xs"
        onClick={clearFilters}
      >
        清除
      </Button>
    </>
  );

  return (
    <PageContainer>
      <PageHeader
        title="审核记录"
        actions={
          <>
            {isDemo && (
              <Button variant="outline" size="sm" onClick={() => setResetOpen(true)}>
                <RotateCcw className="size-3.5" />
                重置数据
              </Button>
            )}
            <Button size="sm" onClick={() => openEditor("new")}>
              <Plus className="size-3.5" />
              新建记录
            </Button>
          </>
        }
      />
      <ReviewMetrics summary={summary} />
      <section
        className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-[0_2px_4px_#192d4b04]"
        aria-label="审核记录列表"
        data-density={density}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 pt-2">
          <div
            role="group"
            aria-label="按审核状态筛选"
            className="flex max-w-full gap-4 overflow-x-auto"
          >
            {(["all", "pending", "approved", "rejected"] as const).map((status) => (
              <button
                type="button"
                key={status}
                aria-pressed={filters.status === status}
                onClick={() => setFilter("status", status)}
                className={cn(
                  "relative flex shrink-0 items-center gap-1.5 border-b-2 pb-2 text-[13px]",
                  filters.status === status
                    ? "border-primary font-medium text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {status === "all" ? "全部记录" : statuses[status].label}
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[10px] leading-none tabular-nums",
                    filters.status === status ? "bg-primary/10" : "bg-muted",
                  )}
                >
                  {status === "all" ? summary.total : summary[status]}
                </span>
              </button>
            ))}
          </div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="视图切换"
              className="inline-flex rounded-md border bg-muted/40 p-0.5"
            >
              <button
                type="button"
                aria-pressed={viewMode === "table"}
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex h-6 items-center gap-1 rounded px-2 text-xs font-medium transition-colors",
                  viewMode === "table"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="size-3.5" />
                列表
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "kanban"}
                onClick={() => setViewMode("kanban")}
                className={cn(
                  "inline-flex h-6 items-center gap-1 rounded px-2 text-xs font-medium transition-colors",
                  viewMode === "kanban"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Columns3 className="size-3.5" />
                看板
              </button>
            </div>
            <ExtensionSlot
              name="reviews.toolbar"
              context={{
                records,
                visibleRecords: visible,
                onNotice: (message) => showNotice(message),
              }}
            />
          </div>
        </div>
        {filters.from && filters.to && filters.from > filters.to && (
          <p role="alert" className="border-b px-3 py-2 text-xs text-destructive">
            开始日期不能晚于结束日期。
          </p>
        )}
        {preview === "data" ? (
          viewMode === "table" ? (
            <DataTable
              data={visible}
              columns={columns}
              getRowId={getRowId}
              storageKey="cols-rev"
              pagination={pagination}
              onPaginationChange={(next) =>
                listUrl.update({ page: next.pageIndex + 1, pageSize: next.pageSize })
              }
              sorting={sorting}
              onSortingChange={(next) => {
                const first = next[0];
                listUrl.update({
                  sort: first?.id ?? "",
                  order: first ? (first.desc ? "desc" : "asc") : "",
                  page: 1,
                });
              }}
              onClearFilters={clearFilters}
              toolbarLeading={filterControls}
            />
          ) : (
            <>
              <FilterBar>{filterControls}</FilterBar>
              <div className="p-3 sm:p-4">
                <KanbanBoard
                  columns={REVIEW_KANBAN_COLUMNS}
                  items={visible}
                  getItemId={(item) => item.id}
                  getItemColumn={(item) => item.status}
                  getItemTitle={(item) => item.customer}
                  onMoveItem={(item, nextStatus) => handleStatusUpdate(item, nextStatus)}
                  renderCard={(item) => (
                    <div className="space-y-2">
                      <button
                        type="button"
                        className="block max-w-full truncate text-left text-sm font-semibold hover:text-primary hover:underline"
                        onClick={() => openDetail(item.id)}
                      >
                        {item.customer}
                      </button>
                      <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">
                        {item.subject}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <span className="font-medium tabular-nums text-foreground">
                          {formatAmount(item.amountCents)}
                        </span>
                        <span className="text-muted-foreground">
                          {item.id} · {item.owner}
                        </span>
                      </div>
                    </div>
                  )}
                />
              </div>
            </>
          )
        ) : (
          <AsyncState
            state={preview}
            onRetry={preview === "loading" ? undefined : () => setPreview("data")}
          />
        )}
      </section>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <SlidersHorizontal className="size-3.5" />
          视图
        </span>
        <Select
          value={density}
          onValueChange={(value) => {
            try {
              setDensity(value === "compact" ? "compact" : "comfortable");
            } catch {
              showNotice("浏览器无法保存显示偏好。", true);
            }
          }}
        >
          <SelectTrigger aria-label="表格密度" className="h-8 w-28 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>显示密度</SelectLabel>
              <SelectItem value="comfortable">舒适密度</SelectItem>
              <SelectItem value="compact">紧凑密度</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
        <Select
          value={preview}
          onValueChange={(value) => {
            if (["data", "loading", "error", "forbidden"].includes(value))
              setPreview(value as Preview);
          }}
        >
          <SelectTrigger aria-label="预览页面状态" className="h-8 w-32 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="data">正常数据</SelectItem>
            <SelectItem value="loading">加载状态</SelectItem>
            <SelectItem value="error">失败状态</SelectItem>
            <SelectItem value="forbidden">无权限状态</SelectItem>
          </SelectContent>
        </Select>
      </div>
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
      <Dialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) requestCloseEditor();
        }}
      >
        <DialogContent size="md" preventOutsideClose={formDirty}>
          <DialogHeader>
            <DialogTitle>{editor?.mode === "edit" ? "编辑审核记录" : "新建审核记录"}</DialogTitle>
            <DialogDescription>请填写客户与审核事项信息，带 * 号为必填项。</DialogDescription>
          </DialogHeader>
          {editor && (
            <ReviewForm
              key={editor.mode === "edit" ? editor.record.id : "new"}
              record={editor.mode === "edit" ? editor.record : undefined}
              onSave={save}
              onCancel={requestCloseEditor}
              onDirtyChange={setFormDirty}
            />
          )}
        </DialogContent>
      </Dialog>
      <ConfirmLeaveDialog open={confirmOpen} onCancel={cancelDiscard} onConfirm={confirmDiscard} />
      <ReviewDetailSheet
        record={detail}
        onClose={() => detailOverlay.close()}
        onEdit={(record) => {
          detailOverlay.close();
          openEditor(record.id, true);
        }}
        onUpdateStatus={handleStatusUpdate}
      />
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>恢复初始数据？</DialogTitle>
            <DialogDescription>
              当前新增与修改的记录将恢复为初始状态，列宽与显示偏好保持不变。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setResetOpen(false)}>
              取消
            </Button>
            <Button
              size="sm"
              onClick={() => {
                try {
                  resetReviews();
                  clearFilters();
                  setPreview("data");
                  detailOverlay.close();
                  closeEditorImmediate();
                  setResetOpen(false);
                  showNotice("已恢复初始数据。");
                } catch {
                  showNotice("重置失败：浏览器本地存储不可用。", true);
                  setResetOpen(false);
                }
              }}
            >
              确认重置
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
