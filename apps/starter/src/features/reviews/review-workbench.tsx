"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  CalendarDays,
  CheckCheck,
  CircleDollarSign,
  ClipboardList,
  Clock3,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "@fde/ui/components/button";
import { Input } from "@fde/ui/components/input";
import { PageHeader } from "@fde/ui/components/page-header";
import { FilterBar } from "@fde/ui/components/filter-bar";
import { DataTable } from "@fde/ui/components/data-table";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@fde/ui/components/sheet";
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
import { ReviewForm } from "./review-form";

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
                className="block max-w-full truncate text-left font-medium hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                aria-label={`查看 ${row.original.id} 详情`}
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
  const metrics = [
    {
      label: "全部审核记录",
      value: String(records.length).padStart(2, "0"),
      detail: "覆盖标准列表与编辑流程",
      icon: ClipboardList,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "待处理事项",
      value: String(records.filter((item) => item.status === "pending").length).padStart(2, "0"),
      detail: "等待负责人确认与审核",
      icon: Clock3,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "已通过记录",
      value: String(records.filter((item) => item.status === "approved").length).padStart(2, "0"),
      detail: "审核完成，可进入交付",
      icon: CheckCheck,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "审核金额合计",
      value: formatAmount(records.reduce((sum, item) => sum + item.amountCents, 0)),
      detail: "全量演示数据 · 人民币",
      icon: CircleDollarSign,
      color: "text-violet-600 bg-violet-50",
    },
  ];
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
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {metrics.map(({ label, value, detail: text, icon: Icon, color }) => (
          <div key={label} className="rounded-xl border bg-white p-5 shadow-[0_2px_4px_#192d4b03]">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">{label}</p>
              <span className={cn("rounded-lg p-2", color)}>
                <Icon className="size-4" />
              </span>
            </div>
            <p
              className={cn(
                "mt-4 font-semibold tracking-tight tabular-nums",
                label === "审核金额合计" ? "text-base sm:text-2xl" : "text-3xl",
              )}
            >
              {value}
            </p>
            <p className="mt-2 text-[11px] text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>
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
                  {status === "all"
                    ? records.length
                    : records.filter((item) => item.status === status).length}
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
            <Search className="absolute top-2.5 left-3 size-4 text-slate-400" />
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
            <Input
              aria-label="开始日期"
              type="date"
              className="w-[145px] text-xs"
              value={filters.from}
              onChange={(event) => setFilter("from", event.target.value)}
            />
            <span className="text-slate-300">—</span>
            <Input
              aria-label="结束日期"
              type="date"
              className="w-[145px] text-xs"
              value={filters.to}
              onChange={(event) => setFilter("to", event.target.value)}
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setFilters((previous) => ({ ...previous, from: "2026-12-14", to: "2026-12-20" }))
            }
          >
            示例近 7 天
          </Button>
          <Button variant="ghost" size="sm" onClick={clearFilters}>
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
          <button className="text-xs underline" onClick={() => setNotice("")}>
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
      <Sheet
        open={!!detail}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader className="border-b p-6">
            <p className="text-xs tracking-wider text-primary">RECORD DETAIL</p>
            <SheetTitle className="text-xl">{detail?.customer}</SheetTitle>
            <SheetDescription>{detail?.id} · 审核记录详情</SheetDescription>
          </SheetHeader>
          {detail && (
            <div className="space-y-7 p-6">
              <div className="flex items-center justify-between">
                <StatusPill tone={statuses[detail.status].tone}>
                  {statuses[detail.status].label}
                </StatusPill>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelected(null);
                    setEditor({ mode: "edit", record: detail });
                  }}
                >
                  编辑记录
                </Button>
              </div>
              <div className="rounded-xl bg-muted p-5">
                <p className="text-xs text-muted-foreground">审核金额</p>
                <p className="mt-2 text-3xl font-semibold tabular-nums">
                  {formatAmount(detail.amountCents)}
                </p>
              </div>
              <dl className="space-y-5 text-sm">
                {[
                  ["审核事项", detail.subject],
                  ["负责人", detail.owner],
                  ["备注", detail.note || "暂无备注"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="mb-1.5 text-xs text-muted-foreground">{label}</dt>
                    <dd className="break-words leading-6">{value}</dd>
                  </div>
                ))}
                <div>
                  <dt className="mb-1.5 text-xs text-muted-foreground">创建时间 · 上海时区</dt>
                  <dd>
                    <DateTimeText value={detail.createdAt} />
                  </dd>
                </div>
                <div>
                  <dt className="mb-1.5 text-xs text-muted-foreground">最近更新</dt>
                  <dd>
                    <DateTimeText value={detail.updatedAt} />
                  </dd>
                </div>
              </dl>
              <div className="flex gap-2 rounded-lg border border-dashed p-3 text-xs leading-5 text-muted-foreground">
                <ArrowDownToLine className="mt-0.5 size-4 shrink-0" />
                生产项目请在服务端接入鉴权、权限、审计和数据持久化。
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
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
