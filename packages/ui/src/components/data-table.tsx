"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  RotateCcw,
} from "lucide-react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type {
  ColumnDef,
  ColumnSizingState,
  PaginationState,
  SortingState,
  VisibilityState,
} from "@tanstack/react-table";
export type { ColumnDef };
import { Button } from "@fde/ui/components/button";
import { Checkbox } from "@fde/ui/components/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@fde/ui/components/dropdown-menu";
import { Input } from "@fde/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@fde/ui/components/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@fde/ui/components/table";
import { AsyncState } from "@fde/ui/components/async-state";
import {
  clampColumnSize,
  DEFAULT_MAX_COLUMN_SIZE,
  DEFAULT_MIN_COLUMN_SIZE,
  parseColumnSizes,
} from "@fde/ui/lib/column-sizing";
import { getPaginationItems } from "@fde/ui/lib/date-utils";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { cn } from "@fde/ui/lib/utils";

const defaultSizes: ColumnSizingState = {};
const parseSizes = (raw: string): ColumnSizingState => parseColumnSizes(raw);
const DEFAULT_PAGE_SIZE_OPTIONS = [6, 10, 20, 50];

export type DataTableColumnMeta = {
  fixed?: "left" | "right";
  align?: "left" | "center" | "right";
};

/**
 * 通用数据表格（TanStack Table v8）。
 * 支持排序、列宽调整（持久化）、列显隐、行选择、左右固定列、
 * 完整分页栏（总数、每页条数、页码省略号、跳页与简单分页模式）以及可选受控 URL 状态同步。
 */
export function DataTable<T>({
  data,
  columns,
  getRowId,
  storageKey,
  pageSize = 6,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  simplePagination = false,
  bordered = false,
  striped = false,
  pagination: controlledPagination,
  onPaginationChange,
  sorting: controlledSorting,
  onSortingChange,
  onClearFilters,
  toolbarLeading,
  toolbarExtra,
  hideTopBar = false,
}: {
  data: T[];
  columns: ColumnDef<T>[];
  getRowId: (row: T) => string;
  storageKey: string;
  pageSize?: number;
  pageSizeOptions?: number[];
  simplePagination?: boolean;
  bordered?: boolean;
  striped?: boolean;
  pagination?: PaginationState;
  onPaginationChange?: (next: PaginationState) => void;
  sorting?: SortingState;
  onSortingChange?: (next: SortingState) => void;
  onClearFilters?: () => void;
  toolbarLeading?: React.ReactNode;
  toolbarExtra?: React.ReactNode;
  hideTopBar?: boolean;
}) {
  const [internalSorting, setInternalSorting] = useState<SortingState>([]);
  const [internalPagination, setInternalPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  });
  const [visibility, setVisibility] = useState<VisibilityState>({});
  const [selection, setSelection] = useState({});
  const [sizes, setSizes] = useStoredValue(storageKey, defaultSizes, parseSizes);
  const [preferenceError, setPreferenceError] = useState(false);
  const [jumpInput, setJumpInput] = useState("");

  const sorting = controlledSorting ?? internalSorting;
  const pagination = controlledPagination ?? internalPagination;

  const updateSorting = (updater: SortingState | ((prev: SortingState) => SortingState)) => {
    const next = typeof updater === "function" ? updater(sorting) : updater;
    if (onSortingChange) onSortingChange(next);
    else setInternalSorting(next);
  };

  const updatePagination = (
    updater: PaginationState | ((prev: PaginationState) => PaginationState),
  ) => {
    const next = typeof updater === "function" ? updater(pagination) : updater;
    if (onPaginationChange) onPaginationChange(next);
    else setInternalPagination(next);
  };

  const tableColumns = useMemo<ColumnDef<T>[]>(
    () => [
      {
        id: "selection",
        size: 44,
        minSize: 44,
        maxSize: 44,
        enableResizing: false,
        enableSorting: false,
        enableHiding: false,
        meta: { fixed: "left", align: "center" } satisfies DataTableColumnMeta,
        header: ({ table }) => (
          <Checkbox
            aria-label="选择本页全部记录"
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(checked) => table.toggleAllPageRowsSelected(!!checked)}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            aria-label={`选择记录 ${row.id}`}
            checked={row.getIsSelected()}
            onCheckedChange={(checked) => row.toggleSelected(!!checked)}
          />
        ),
      },
      ...columns,
    ],
    [columns],
  );

  // TanStack Table v8 返回的实例含有可变方法，不能交给 React Compiler 自动记忆化。
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns: tableColumns,
    getRowId,
    defaultColumn: {
      minSize: DEFAULT_MIN_COLUMN_SIZE,
      maxSize: DEFAULT_MAX_COLUMN_SIZE,
      size: 180,
    },
    state: {
      sorting,
      pagination,
      columnVisibility: visibility,
      rowSelection: selection,
      columnSizing: sizes,
    },
    onSortingChange: updateSorting,
    onPaginationChange: updatePagination,
    onColumnVisibilityChange: setVisibility,
    onRowSelectionChange: setSelection,
    onColumnSizingChange: (update) => {
      try {
        setSizes(update);
        setPreferenceError(false);
      } catch {
        setPreferenceError(true);
      }
    },
    columnResizeMode: "onEnd",
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const pageCount = Math.max(1, table.getPageCount());
  const currentPage = Math.min(pageCount, table.getState().pagination.pageIndex + 1);
  const currentPageSize = table.getState().pagination.pageSize;
  const pageItems = useMemo(
    () => getPaginationItems(currentPage, pageCount),
    [currentPage, pageCount],
  );
  const selectedCount = table.getFilteredSelectedRowModel().rows.length;

  const handleJump = () => {
    const parsed = Number(jumpInput.trim());
    if (!Number.isInteger(parsed)) return;
    const clamped = Math.max(1, Math.min(pageCount, parsed));
    table.setPageIndex(clamped - 1);
    setJumpInput("");
  };

  return (
    <div>
      {!hideTopBar && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          {toolbarLeading ? (
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{toolbarLeading}</div>
          ) : (
            <p className="text-xs text-muted-foreground" aria-live="polite">
              共 <span className="font-semibold text-foreground tabular-nums">{data.length}</span>{" "}
              条记录
              {selectedCount > 0 && ` · 已选择 ${selectedCount} 条`}
            </p>
          )}
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {toolbarLeading && (
              <span className="mr-1 text-xs text-muted-foreground tabular-nums" aria-live="polite">
                {data.length} 条{selectedCount > 0 && ` · 已选择 ${selectedCount} 条`}
              </span>
            )}
            {toolbarExtra}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-xs"
              onClick={() => table.resetColumnSizing()}
            >
              <RotateCcw className="size-3.5" />
              重置列宽
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                  <Columns3 className="size-3.5" />
                  显示列
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>选择显示字段</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {table
                  .getAllLeafColumns()
                  .filter((column) => column.getCanHide())
                  .map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) => column.toggleVisibility(value)}
                    >
                      {typeof column.columnDef.header === "string"
                        ? column.columnDef.header
                        : column.id}
                    </DropdownMenuCheckboxItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      )}
      {preferenceError && (
        <p role="alert" className="px-4 pb-2 text-xs text-destructive">
          浏览器无法保存列宽，请检查本地存储设置。
        </p>
      )}
      <Table
        className={cn("fde-data-table table-fixed border-t", bordered && "border-x")}
        style={{ width: table.getTotalSize(), minWidth: "100%" }}
      >
        <TableHeader className="bg-muted/60">
          <TableRow className="hover:bg-transparent">
            {table.getHeaderGroups()[0]?.headers.map((header) => {
              const meta = header.column.columnDef.meta as DataTableColumnMeta | undefined;
              const isLeft = meta?.fixed === "left";
              const isRight = meta?.fixed === "right";
              return (
                <TableHead
                  key={header.id}
                  style={{ width: header.getSize() }}
                  className={cn(
                    "relative h-9 px-3 text-xs font-medium text-muted-foreground",
                    bordered && "border-r last:border-r-0",
                    meta?.align === "center" && "text-center",
                    meta?.align === "right" && "text-right",
                    isLeft && "sticky left-0 z-10 bg-muted/95 backdrop-blur-xs",
                    isRight &&
                      "sticky right-0 z-10 border-l border-border/60 bg-muted/95 backdrop-blur-xs",
                  )}
                  aria-sort={
                    header.column.getCanSort()
                      ? header.column.getIsSorted() === "asc"
                        ? "ascending"
                        : header.column.getIsSorted() === "desc"
                          ? "descending"
                          : "none"
                      : undefined
                  }
                >
                  {header.column.getCanSort() ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded focus-visible:outline-2 focus-visible:outline-ring"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getIsSorted() === "asc" ? (
                        <ArrowUp className="size-3" />
                      ) : header.column.getIsSorted() === "desc" ? (
                        <ArrowDown className="size-3" />
                      ) : (
                        <ArrowUpDown className="size-3 opacity-40" />
                      )}
                    </button>
                  ) : (
                    flexRender(header.column.columnDef.header, header.getContext())
                  )}
                  {header.column.getCanResize() &&
                    (() => {
                      const columnLabel =
                        typeof header.column.columnDef.header === "string"
                          ? header.column.columnDef.header
                          : header.column.id;
                      const minSize = header.column.columnDef.minSize ?? DEFAULT_MIN_COLUMN_SIZE;
                      const maxSize = header.column.columnDef.maxSize ?? DEFAULT_MAX_COLUMN_SIZE;
                      return (
                        <div
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={`调整${columnLabel}列宽`}
                          aria-valuenow={header.getSize()}
                          aria-valuemin={minSize}
                          aria-valuemax={maxSize}
                          tabIndex={0}
                          onMouseDown={header.getResizeHandler()}
                          onTouchStart={header.getResizeHandler()}
                          onDoubleClick={() => header.column.resetSize()}
                          onKeyDown={(event) => {
                            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                              event.preventDefault();
                              const width = clampColumnSize(
                                header.getSize() + (event.key === "ArrowRight" ? 16 : -16),
                                minSize,
                                maxSize,
                              );
                              table.setColumnSizing((previous) => ({
                                ...previous,
                                [header.column.id]: width,
                              }));
                            } else if (event.key === "Home") header.column.resetSize();
                          }}
                          className="absolute inset-y-2 right-0 w-1.5 cursor-col-resize touch-none rounded hover:bg-primary/30 focus:bg-primary/40 focus:outline-none"
                        />
                      );
                    })()}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row, rowIndex) => (
            <TableRow
              key={row.id}
              data-state={row.getIsSelected() ? "selected" : undefined}
              className={cn(
                "group transition-colors hover:bg-accent/40",
                striped && rowIndex % 2 === 1 && "bg-muted/25",
              )}
            >
              {row.getVisibleCells().map((cell) => {
                const meta = cell.column.columnDef.meta as DataTableColumnMeta | undefined;
                const isLeft = meta?.fixed === "left";
                const isRight = meta?.fixed === "right";
                return (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      "overflow-hidden px-3 text-sm",
                      bordered && "border-r last:border-r-0",
                      meta?.align === "center" && "text-center",
                      meta?.align === "right" && "text-right",
                      isLeft &&
                        "sticky left-0 z-10 bg-card transition-colors group-hover:bg-accent/40 group-data-[state=selected]:bg-muted",
                      isRight &&
                        "sticky right-0 z-10 border-l border-border/60 bg-card transition-colors group-hover:bg-accent/40 group-data-[state=selected]:bg-muted",
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {data.length === 0 && <AsyncState state="empty" onRetry={onClearFilters} />}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          {simplePagination ? (
            <span className="tabular-nums">第 {currentPage} 页</span>
          ) : (
            <span className="tabular-nums">
              每页 {currentPageSize} 条 · 第 {currentPage} / {pageCount} 页
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!simplePagination && (
            <Select
              value={String(currentPageSize)}
              onValueChange={(val) => {
                const nextSize = Number(val);
                if (Number.isInteger(nextSize) && nextSize > 0) {
                  updatePagination({ pageIndex: 0, pageSize: nextSize });
                }
              }}
            >
              <SelectTrigger aria-label="每页条数" className="h-8 w-[104px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size} 条/页
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="上一页"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft className="size-4" />
            </Button>
            {!simplePagination &&
              pageItems.map((item, idx) =>
                item === "..." ? (
                  <span key={`ellipsis-${idx}`} className="px-1.5 text-muted-foreground">
                    …
                  </span>
                ) : (
                  <Button
                    key={item}
                    type="button"
                    variant={item === currentPage ? "default" : "outline"}
                    size="icon-sm"
                    aria-label={`第 ${item} 页`}
                    aria-current={item === currentPage ? "page" : undefined}
                    className="min-w-8 px-2 text-xs tabular-nums"
                    onClick={() => table.setPageIndex(item - 1)}
                  >
                    {item}
                  </Button>
                ),
              )}
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="下一页"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
          {!simplePagination && pageCount > 1 && (
            <form
              className="hidden items-center gap-1.5 sm:flex"
              onSubmit={(event) => {
                event.preventDefault();
                handleJump();
              }}
            >
              <span>跳至</span>
              <Input
                aria-label="跳转页码"
                inputMode="numeric"
                value={jumpInput}
                onChange={(event) => setJumpInput(event.target.value)}
                onBlur={handleJump}
                placeholder={String(currentPage)}
                className="h-8 w-12 px-1.5 text-center text-xs tabular-nums"
              />
              <span>页</span>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
