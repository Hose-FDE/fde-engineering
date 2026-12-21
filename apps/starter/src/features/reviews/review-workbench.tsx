"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { Input } from "@fde/ui/components/input";
import { Label } from "@fde/ui/components/label";
import { PageHeader } from "@fde/ui/components/page-header";
import { FilterBar } from "@fde/ui/components/filter-bar";
import { DataTable } from "@fde/ui/components/data-table";
import type { ColumnDef } from "@fde/ui/components/data-table";
import { StatusPill } from "@fde/ui/components/status-pill";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import { AsyncState } from "@fde/ui/components/async-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { cn } from "@fde/ui/lib/utils";
import {
  emptyFilters,
  filterReviews,
  formatAmount,
  moneyToCents,
  parseReviews,
  statuses,
} from "./domain";
import type { Review, ReviewFilters, ReviewInput } from "./domain";
import { initialReviews } from "./fixtures";
import { ReviewDetailSheet } from "./review-detail-sheet";
import { ReviewForm } from "./review-form";
import { ReviewMetrics } from "./review-metrics";
import type { ReviewSummary } from "./review-metrics";

type Editor = { mode: "new" } | { mode: "edit"; record: Review };
type Preview = "data" | "loading" | "error" | "forbidden";
const parseDensity = (raw: string) =>
  JSON.parse(raw) === "compact" ? ("compact" as const) : ("comfortable" as const);
const getRowId = (row: Review) => row.id;

export function ReviewWorkbench() {
  const [records, setRecords] = useStoredValue("fde.demo.reviews.v1", initialReviews, parseReviews);
  const [density, setDensity] = useStoredValue<"compact" | "comfortable">(
    "fde.ui.density.v1",
    "comfortable",
    parseDensity,
  );
  const [filters, setFilters] = useState<ReviewFilters>(emptyFilters);
  const [preview, setPreview] = useState<Preview>("data");
  const [selected, setSelected] = useState<string | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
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
  const visible = useMemo(() => filterReviews(records, filters), [records, filters]);
  const detail = records.find((record) => record.id === selected);
  const setFilter = <K extends keyof ReviewFilters>(key: K, value: ReviewFilters[K]) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const clearFilters = () => setFilters(emptyFilters);
  const columns = useMemo<ColumnDef<Review>[]>(
    () => [
      {
        id: "customer",
        accessorKey: "customer",
        header: "客户 / 审核事项",
        size: 270,
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold",
                row.index % 3 === 0
                  ? "bg-blue-50 text-blue-600"
                  : row.index % 3 === 1
                    ? "bg-teal-50 text-teal-700"
                    : "bg-violet-50 text-violet-600",
              )}
            >
              {row.original.customer.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <button
                type="button"
                className="block max-w-full truncate text-left font-medium hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                aria-label={`查看 ${row.original.customer}（${row.original.id}）详情`}
                onClick={() => setSelected(row.original.id)}
              >
                {row.original.customer}
              </button>
              <p
                title={row.original.subject}
                className="mt-1 truncate text-xs text-muted-foreground"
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
          <span className="whitespace-nowrap text-slate-600">{row.original.owner}</span>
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
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            className="text-primary"
            aria-label={`编辑 ${row.original.id}`}
            onClick={() => setEditor({ mode: "edit", record: row.original })}
          >
            编辑
            <ArrowUpRight className="size-3" />
          </Button>
        ),
      },
    ],
    [],
  );
  const save = (input: ReviewInput) => {
    const now = new Date().toISOString();
    const { amount, ...fields } = input;
    const record: Review = {
      ...fields,
      amountCents: moneyToCents(amount),
      id:
        editor?.mode === "edit"
          ? editor.record.id
          : `RV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      createdAt: editor?.mode === "edit" ? editor.record.createdAt : now,
      updatedAt: now,
    };
    setRecords((previous) =>
      editor?.mode === "edit"
        ? previous.map((item) => (item.id === record.id ? record : item))
        : [record, ...previous],
    );
    setEditor(null);
    setNoticeError(false);
    setNotice("记录已保存到当前浏览器。");
  };
  return (
    <>
      <PageHeader
        eyebrow="BUSINESS TEMPLATE / 01"
        title="审核记录"
        description="从一张标准列表开始，让每个项目拥有一致的交付体验。"
        actions={
          <>
            <Button variant="outline" onClick={() => setResetOpen(true)}>
              <RotateCcw className="size-4" />
              重置演示
            </Button>
            <Button onClick={() => setEditor({ mode: "new" })}>
              <Plus className="size-4" />
              新建记录
            </Button>
          </>
        }
      />
      <ReviewMetrics summary={summary} />
      <section
        className="overflow-hidden rounded-xl border bg-white shadow-[0_3px_8px_#192d4b03]"
        aria-label="审核记录列表"
        data-density={density}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 pt-4 sm:px-5">
          <div
            role="group"
            aria-label="按审核状态筛选"
            className="flex max-w-full gap-5 overflow-x-auto"
          >
            {(["all", "pending", "approved", "rejected"] as const).map((status) => (
              <button
                type="button"
                key={status}
                aria-pressed={filters.status === status}
                onClick={() => setFilter("status", status)}
                className={cn(
                  "relative flex shrink-0 items-center gap-2 border-b-2 pb-4 text-sm",
                  filters.status === status
                    ? "border-primary font-medium text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {status === "all" ? "全部记录" : statuses[status].label}
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[10px]",
                    filters.status === status ? "bg-primary/8" : "bg-muted",
                  )}
                >
                  {status === "all" ? summary.total : summary[status]}
                </span>
              </button>
            ))}
          </div>
          <span className="mb-3 hidden text-[10px] text-slate-400 sm:inline">指标基于全部记录</span>
        </div>
        <FilterBar
          summary={
            <span>
              {filters.search || filters.status !== "all" || filters.from || filters.to
                ? "筛选已生效 · "
                : "支持客户、事项、编号与负责人搜索 · "}
              日期按上海时区筛选，包含起止当天
            </span>
          }
        >
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
            <Input
              aria-label="搜索审核记录"
              placeholder="搜索客户、事项、编号…"
              className="pl-9"
              value={filters.search}
              onChange={(event) => setFilter("search", event.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CalendarDays className="ml-1 hidden size-4 text-slate-400 sm:block" />
            <Label
              htmlFor="review-filter-from"
              className="text-xs font-normal text-muted-foreground"
            >
              开始日期
            </Label>
            <Input
              id="review-filter-from"
              type="date"
              className="w-[140px] text-xs"
              value={filters.from}
              onChange={(event) => setFilter("from", event.target.value)}
            />
            <span className="text-slate-300" aria-hidden="true">
              —
            </span>
            <Label htmlFor="review-filter-to" className="text-xs font-normal text-muted-foreground">
              结束日期
            </Label>
            <Input
              id="review-filter-to"
              type="date"
              className="w-[140px] text-xs"
              value={filters.to}
              onChange={(event) => setFilter("to", event.target.value)}
            />
          </div>
          {/* 与 initialReviews 合成数据的最新业务日（2026-12-20）保持一致，便于稳定演示与测试。 */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              setFilters((previous) => ({ ...previous, from: "2026-12-14", to: "2026-12-20" }))
            }
          >
            示例近 7 天
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
            清除
          </Button>
        </FilterBar>
        {filters.from && filters.to && filters.from > filters.to && (
          <p role="alert" className="px-4 pt-3 text-xs text-destructive">
            开始日期不能晚于结束日期。
          </p>
        )}
        {preview === "data" ? (
          <DataTable
            data={visible}
            columns={columns}
            getRowId={getRowId}
            storageKey="fde.ui.review-columns.v1"
            onClearFilters={clearFilters}
          />
        ) : (
          <AsyncState
            state={preview}
            onRetry={preview === "loading" ? undefined : () => setPreview("data")}
          />
        )}
      </section>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed bg-white/40 p-4">
        <div className="flex items-start gap-3">
          <SlidersHorizontal className="mt-0.5 size-4 text-slate-400" />
          <div>
            <p className="text-xs font-medium">交互规范预览</p>
            <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
              当前数据仅用于样板演示；可预览不同状态，拖动列边界调整宽度。
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={density}
            onValueChange={(value) => {
              try {
                setDensity(value === "compact" ? "compact" : "comfortable");
              } catch {
                setNoticeError(true);
                setNotice("浏览器无法保存显示偏好。");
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
      </div>
      {notice && (
        <div
          role={noticeError ? "alert" : "status"}
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 text-sm",
            noticeError
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-100 bg-emerald-50 text-emerald-800",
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
          if (!open) setEditor(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editor?.mode === "edit" ? "编辑审核记录" : "新建审核记录"}</DialogTitle>
            <DialogDescription>演示表单 · 必填项已标记，保存到当前浏览器。</DialogDescription>
          </DialogHeader>
          {editor && (
            <ReviewForm
              key={editor.mode === "edit" ? editor.record.id : "new"}
              record={editor.mode === "edit" ? editor.record : undefined}
              onSave={save}
              onCancel={() => setEditor(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      <ReviewDetailSheet
        record={detail}
        onClose={() => setSelected(null)}
        onEdit={(record) => {
          setSelected(null);
          setEditor({ mode: "edit", record });
        }}
      />
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>重置当前浏览器的演示数据？</DialogTitle>
            <DialogDescription>
              新建和编辑的演示记录将被初始样例替换，列宽和密度偏好保留。
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              取消
            </Button>
            <Button
              onClick={() => {
                try {
                  setRecords(initialReviews);
                  clearFilters();
                  setPreview("data");
                  setResetOpen(false);
                  setNoticeError(false);
                  setNotice("已恢复初始演示数据。");
                } catch {
                  setNoticeError(true);
                  setNotice("重置失败：浏览器本地存储不可用。");
                  setResetOpen(false);
                }
              }}
            >
              确认重置
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
