"use client";

import { useMemo, useState } from "react";
import {
  Download,
  Eye,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Activity,
} from "lucide-react";
import { Badge } from "@fde/ui/components/badge";
import { Button } from "@fde/ui/components/button";
import { DataTable } from "@fde/ui/components/data-table";
import type { ColumnDef, DataTableColumnMeta } from "@fde/ui/components/data-table";
import { DateRangePicker } from "@fde/ui/components/date-picker";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import { DescriptionList, DetailSection } from "@fde/ui/components/detail-section";
import { Input } from "@fde/ui/components/input";
import { MetricGrid } from "@fde/ui/components/metric-grid";
import { PageContainer } from "@fde/ui/components/page-container";
import { PageHeader } from "@fde/ui/components/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@fde/ui/components/select";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@fde/ui/components/sheet";
import { StatusPill } from "@fde/ui/components/status-pill";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { useSetup } from "@/core/setup/setup-provider";
import { cn } from "@fde/ui/lib/utils";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_LOGS_STORAGE_KEY,
  AUDIT_RESULT_META,
  buildAuditLogsCsv,
  computeAuditDiff,
  emptyAuditFilters,
  filterAuditLogs,
  initialAuditLogs,
  parseAuditLogs,
} from "./audit-domain";
import type { AuditAction, AuditFilters, AuditLogEntry, AuditResult } from "./audit-domain";

const getRowId = (row: AuditLogEntry) => row.id;
const EMPTY_LOGS: AuditLogEntry[] = [];

export function AuditSettings() {
  const { isDemo } = useSetup();
  const [logs] = useStoredValue(
    AUDIT_LOGS_STORAGE_KEY,
    isDemo ? initialAuditLogs : EMPTY_LOGS,
    parseAuditLogs,
  );
  const [filters, setFilters] = useState<AuditFilters>(emptyAuditFilters);
  const [selected, setSelected] = useState<AuditLogEntry | null>(null);
  const [notice, setNotice] = useState("");

  const visibleLogs = useMemo(() => filterAuditLogs(logs, filters), [logs, filters]);

  const stats = useMemo(
    () => ({
      total: logs.length,
      success: logs.filter((l) => l.result === "success").length,
      failed: logs.filter((l) => l.result === "failed").length,
      denied: logs.filter((l) => l.result === "denied").length,
    }),
    [logs],
  );

  const handleExport = () => {
    const csv = buildAuditLogsCsv(visibleLogs);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice(`已导出 ${visibleLogs.length} 条审计日志。`);
  };

  const columns = useMemo<ColumnDef<AuditLogEntry>[]>(
    () => [
      {
        id: "timestamp",
        accessorKey: "timestamp",
        header: "发生时间",
        size: 175,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            <DateTimeText value={row.original.timestamp} />
          </span>
        ),
      },
      {
        id: "actor",
        accessorKey: "actor",
        header: "操作人 / 部门",
        size: 145,
        cell: ({ row }) => (
          <div>
            <p className="text-sm font-medium">{row.original.actor}</p>
            <p className="text-xs text-muted-foreground">{row.original.actorDept}</p>
          </div>
        ),
      },
      {
        id: "action",
        accessorKey: "action",
        header: "动作 / 资源",
        size: 165,
        cell: ({ row }) => (
          <div className="space-y-1">
            <Badge variant="secondary" className="font-normal">
              {AUDIT_ACTION_LABELS[row.original.action]}
            </Badge>
            <p className="text-xs text-muted-foreground">
              {row.original.resource} · {row.original.recordId}
            </p>
          </div>
        ),
      },
      {
        id: "summary",
        accessorKey: "summary",
        header: "变更摘要",
        size: 250,
        cell: ({ row }) => (
          <p className="line-clamp-2 text-xs leading-5 text-foreground">{row.original.summary}</p>
        ),
      },
      {
        id: "result",
        accessorKey: "result",
        header: "结果",
        size: 100,
        cell: ({ row }) => (
          <StatusPill tone={AUDIT_RESULT_META[row.original.result].tone}>
            {AUDIT_RESULT_META[row.original.result].label}
          </StatusPill>
        ),
      },
      {
        id: "requestId",
        accessorKey: "requestId",
        header: "来源 IP / 请求编号",
        size: 175,
        cell: ({ row }) => (
          <div className="font-mono text-[11px] text-muted-foreground">
            <p>{row.original.ip}</p>
            <p>{row.original.requestId}</p>
          </div>
        ),
      },
      {
        id: "actions",
        header: "详情",
        size: 90,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        meta: { fixed: "right", align: "center" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-primary"
            aria-label={`查看 ${row.original.id} 详情`}
            onClick={() => setSelected(row.original)}
          >
            <Eye className="size-3.5" />
            Diff
          </Button>
        ),
      },
    ],
    [],
  );

  const selectedDiff = useMemo(
    () => (selected ? computeAuditDiff(selected.before, selected.after) : []),
    [selected],
  );

  return (
    <PageContainer>
      <PageHeader
        title="审计日志"
        actions={
          <Button type="button" variant="outline" size="sm" onClick={handleExport}>
            <Download className="size-3.5" />
            导出 CSV
          </Button>
        }
      />

      <MetricGrid
        items={[
          {
            id: "total",
            label: "日志总数",
            value: String(stats.total).padStart(2, "0"),
            detail: "敏感字段默认脱敏",
            icon: Activity,
            tone: "primary",
          },
          {
            id: "success",
            label: "执行成功",
            value: String(stats.success).padStart(2, "0"),
            detail: "正常完成记录",
            icon: ShieldCheck,
            tone: "success",
          },
          {
            id: "failed",
            label: "执行失败",
            value: String(stats.failed).padStart(2, "0"),
            detail: "待排查异常",
            icon: ShieldAlert,
            tone: "warning",
          },
          {
            id: "denied",
            label: "访问拒绝",
            value: String(stats.denied).padStart(2, "0"),
            detail: "策略或账号拦截",
            icon: ShieldX,
            tone: "neutral",
          },
        ]}
      />

      <section
        className="overflow-hidden rounded-xl border bg-card shadow-xs"
        aria-label="审计日志列表"
      >
        {notice && (
          <p
            role="status"
            className="border-b bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground"
          >
            {notice}
          </p>
        )}
        <DataTable
          data={visibleLogs}
          columns={columns}
          getRowId={getRowId}
          storageKey="fde.ui.audit-columns.v1"
          pageSize={10}
          onClearFilters={() => setFilters(emptyAuditFilters)}
          toolbarLeading={
            <>
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
                <Input
                  aria-label="搜索审计日志"
                  placeholder="搜索操作人、资源、请求编号…"
                  className="h-8 pl-8 text-xs"
                  value={filters.search}
                  onChange={(event) =>
                    setFilters((prev) => ({ ...prev, search: event.target.value }))
                  }
                />
              </div>
              <Select
                value={filters.action}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, action: value as AuditAction | "all" }))
                }
              >
                <SelectTrigger className="h-8 w-28 text-xs" aria-label="筛选动作类型">
                  <SelectValue placeholder="动作类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部动作</SelectItem>
                  {(Object.keys(AUDIT_ACTION_LABELS) as AuditAction[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {AUDIT_ACTION_LABELS[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={filters.result}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, result: value as AuditResult | "all" }))
                }
              >
                <SelectTrigger className="h-8 w-28 text-xs" aria-label="筛选执行结果">
                  <SelectValue placeholder="执行结果" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部结果</SelectItem>
                  <SelectItem value="success">成功</SelectItem>
                  <SelectItem value="failed">失败</SelectItem>
                  <SelectItem value="denied">拒绝</SelectItem>
                </SelectContent>
              </Select>
              <DateRangePicker
                label="日期范围"
                from={filters.from}
                to={filters.to}
                referenceDate="2026-12-20"
                onChange={(next) =>
                  setFilters((prev) => ({ ...prev, from: next.from, to: next.to }))
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs"
                onClick={() => setFilters(emptyAuditFilters)}
              >
                清除
              </Button>
            </>
          }
        />
      </section>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <SheetContent size="lg">
          <SheetHeader>
            <SheetTitle>审计记录详情</SheetTitle>
            <SheetDescription>
              {selected ? `${selected.id} · ${selected.resource}（${selected.recordId}）` : ""}
            </SheetDescription>
          </SheetHeader>
          {selected && (
            <SheetBody>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{AUDIT_ACTION_LABELS[selected.action]}</Badge>
                  <StatusPill tone={AUDIT_RESULT_META[selected.result].tone}>
                    {AUDIT_RESULT_META[selected.result].label}
                  </StatusPill>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  {selected.requestId}
                </span>
              </div>

              <DetailSection title="请求上下文">
                <DescriptionList
                  columns={2}
                  items={[
                    {
                      id: "actor",
                      label: "操作人",
                      value: `${selected.actor}（${selected.actorDept}）`,
                    },
                    {
                      id: "ip",
                      label: "来源 IP",
                      value: <span className="font-mono text-xs">{selected.ip}</span>,
                    },
                    {
                      id: "time",
                      label: "发生时间 · 上海时区",
                      value: <DateTimeText value={selected.timestamp} />,
                      span: "full",
                    },
                    { id: "summary", label: "变更摘要", value: selected.summary, span: "full" },
                  ]}
                />
              </DetailSection>

              <DetailSection title="字段级变更对比">
                {selectedDiff.length === 0 ? (
                  <p className="text-xs text-muted-foreground">该操作未记录字段级快照。</p>
                ) : (
                  <div className="overflow-hidden rounded-lg border">
                    <table className="w-full text-xs">
                      <thead className="border-b bg-muted/50 text-left text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 font-medium">字段</th>
                          <th className="px-3 py-2 font-medium">变更前</th>
                          <th className="px-3 py-2 font-medium">变更后</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {selectedDiff.map((row) => (
                          <tr
                            key={row.field}
                            className={cn(row.changed && "bg-amber-50/50 dark:bg-amber-950/20")}
                          >
                            <td className="px-3 py-2.5 font-mono font-medium">
                              <span className="inline-flex items-center gap-1">
                                {row.field}
                                {row.redacted && (
                                  <span
                                    title="敏感字段已脱敏"
                                    className="inline-flex items-center gap-0.5 rounded bg-muted px-1 py-0.5 font-sans text-[10px] font-normal text-muted-foreground"
                                  >
                                    <Lock className="size-2.5" aria-hidden="true" />
                                    脱敏
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-muted-foreground">
                              {row.before}
                            </td>
                            <td
                              className={cn(
                                "px-3 py-2.5 font-mono",
                                row.changed && "font-semibold text-foreground",
                              )}
                            >
                              {row.after}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </DetailSection>
            </SheetBody>
          )}
        </SheetContent>
      </Sheet>
    </PageContainer>
  );
}
