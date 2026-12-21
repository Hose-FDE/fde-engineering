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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@fde/ui/components/table";
import { AsyncState } from "@fde/ui/components/async-state";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";

const DEFAULT_MIN_COLUMN_SIZE = 100;
const DEFAULT_MAX_COLUMN_SIZE = 600;
const defaultSizes: ColumnSizingState = {};
function parseSizes(raw: string): ColumnSizingState {
  const candidate: unknown = JSON.parse(raw);
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return {};
  return Object.fromEntries(
    Object.entries(candidate).filter(
      ([, value]) =>
        typeof value === "number" &&
        value >= DEFAULT_MIN_COLUMN_SIZE &&
        value <= DEFAULT_MAX_COLUMN_SIZE,
    ),
  );
}

/**
 * 通用本地数据表格（TanStack Table v8）。
 * 注意：筛选/分页在客户端执行；若接入批量操作，请留意筛选变化时 rowSelection 仍可能保留隐藏行 ID。
 */
export function DataTable<T>({
  data,
  columns,
  getRowId,
  storageKey,
  pageSize = 6,
  onClearFilters,
}: {
  data: T[];
  columns: ColumnDef<T>[];
  getRowId: (row: T) => string;
  storageKey: string;
  pageSize?: number;
  onClearFilters?: () => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [visibility, setVisibility] = useState<VisibilityState>({});
  const [selection, setSelection] = useState({});
  const [sizes, setSizes] = useStoredValue(storageKey, defaultSizes, parseSizes);
  const [preferenceError, setPreferenceError] = useState(false);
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
    state: { sorting, columnVisibility: visibility, rowSelection: selection, columnSizing: sizes },
    onSortingChange: setSorting,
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
    initialState: { pagination: { pageSize } },
  });
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          共 <span className="font-semibold text-foreground">{data.length}</span> 条记录
          {table.getFilteredSelectedRowModel().rows.length > 0 &&
            ` · 已选择 ${table.getFilteredSelectedRowModel().rows.length} 条`}
        </p>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => table.resetColumnSizing()}>
            <RotateCcw className="size-3.5" />
            重置列宽
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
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
      {preferenceError && (
        <p role="alert" className="px-4 pb-2 text-xs text-destructive">
          浏览器无法保存列宽，请检查本地存储设置。
        </p>
      )}
      <Table
        className="fde-data-table table-fixed"
        style={{ width: table.getTotalSize(), minWidth: "100%" }}
      >
        <TableHeader className="bg-muted/70">
          <TableRow>
            {table.getHeaderGroups()[0]?.headers.map((header) => (
              <TableHead
                key={header.id}
                style={{ width: header.getSize() }}
                className="relative h-11 px-4 text-xs font-medium text-muted-foreground"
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
                    className="flex items-center gap-1.5 rounded focus-visible:outline-2 focus-visible:outline-ring"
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
                            const width = Math.max(
                              minSize,
                              Math.min(
                                maxSize,
                                header.getSize() + (event.key === "ArrowRight" ? 16 : -16),
                              ),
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
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              data-state={row.getIsSelected() ? "selected" : undefined}
              className="hover:bg-accent/35"
            >
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id} className="overflow-hidden px-4 text-sm">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {data.length === 0 && <AsyncState state="empty" onRetry={onClearFilters} />}
      <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground">
        <span>
          每页 {pageSize} 条 · 第 {table.getState().pagination.pageIndex + 1} /{" "}
          {Math.max(1, table.getPageCount())} 页
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="上一页"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="下一页"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
