"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { Badge } from "@fde/ui/components/badge";
import { Button } from "@fde/ui/components/button";
import { Checkbox } from "@fde/ui/components/checkbox";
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
import { cn } from "@fde/ui/lib/utils";

export type DataSelectorColumn<T> = {
  id: string;
  header: string;
  className?: string;
  cell: (item: T) => ReactNode;
};

/**
 * 关联记录数据选择器弹窗（支持单选/多选、关键字搜索与前端分页）。
 * 纯受控数据与回调组件，不依赖具体路由或请求层。
 */
export function DataSelector<T>({
  open,
  onOpenChange,
  title,
  description = "检索并选择需要关联的业务记录。",
  items,
  columns,
  getItemId,
  getItemLabel,
  getSearchText,
  selectedIds,
  onConfirm,
  mode = "multi",
  pageSize = 6,
  searchPlaceholder = "输入关键字搜索…",
  confirmLabel = "确认选择",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  items: readonly T[];
  columns: readonly DataSelectorColumn<T>[];
  getItemId: (item: T) => string;
  getItemLabel: (item: T) => string;
  getSearchText: (item: T) => string;
  selectedIds: readonly string[];
  onConfirm: (selectedItems: T[]) => void;
  mode?: "single" | "multi";
  pageSize?: number;
  searchPlaceholder?: string;
  confirmLabel?: string;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [draftIds, setDraftIds] = useState<string[] | null>(null);

  const activeIds = useMemo(() => draftIds ?? [...selectedIds], [draftIds, selectedIds]);
  const activeIdSet = useMemo(() => new Set(activeIds), [activeIds]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("zh-CN");
    if (!query) return items;
    return items.filter((item) => getSearchText(item).toLocaleLowerCase("zh-CN").includes(query));
  }, [items, search, getSearchText]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const itemMap = useMemo(
    () => new Map(items.map((item) => [getItemId(item), item])),
    [items, getItemId],
  );

  const closeReset = () => {
    setDraftIds(null);
    setSearch("");
    setPage(1);
  };

  const toggleItem = (id: string) => {
    if (mode === "single") {
      setDraftIds(activeIdSet.has(id) ? [] : [id]);
      return;
    }
    const next = new Set(activeIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setDraftIds(Array.from(next));
  };

  const allPageSelected =
    mode === "multi" &&
    pageItems.length > 0 &&
    pageItems.every((item) => activeIdSet.has(getItemId(item)));

  const togglePageAll = () => {
    if (mode !== "multi") return;
    const next = new Set(activeIds);
    if (allPageSelected) {
      for (const item of pageItems) next.delete(getItemId(item));
    } else {
      for (const item of pageItems) next.add(getItemId(item));
    }
    setDraftIds(Array.from(next));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) closeReset();
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <Input
                aria-label="搜索可选记录"
                placeholder={searchPlaceholder}
                className="pl-9"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              共 {filtered.length} 条 · 已选 {activeIds.length} 项
            </span>
          </div>

          {activeIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border bg-muted/30 px-3 py-2">
              <span className="mr-1 text-xs text-muted-foreground">已选：</span>
              {activeIds.slice(0, 8).map((id) => {
                const item = itemMap.get(id);
                const label = item ? getItemLabel(item) : id;
                return (
                  <Badge key={id} variant="secondary" className="gap-1 pr-1 font-normal">
                    <span className="max-w-40 truncate">{label}</span>
                    <button
                      type="button"
                      aria-label={`移除 ${label}`}
                      className="rounded-sm p-0.5 hover:bg-muted-foreground/20"
                      onClick={() => toggleItem(id)}
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                );
              })}
              {activeIds.length > 8 && (
                <span className="text-xs text-muted-foreground">等 {activeIds.length} 项</span>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="ml-auto h-6 px-2 text-xs"
                onClick={() => setDraftIds([])}
              >
                清空
              </Button>
            </div>
          )}

          <div className="overflow-hidden rounded-lg border">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="w-10 px-3 py-2.5 text-center font-medium">
                      {mode === "multi" ? (
                        <Checkbox
                          aria-label="全选当前页"
                          checked={allPageSelected}
                          onCheckedChange={togglePageAll}
                        />
                      ) : (
                        <span className="sr-only">选择</span>
                      )}
                    </th>
                    {columns.map((col) => (
                      <th
                        key={col.id}
                        className={cn("px-3 py-2.5 font-medium whitespace-nowrap", col.className)}
                      >
                        {col.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pageItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length + 1}
                        className="px-4 py-10 text-center text-xs text-muted-foreground"
                      >
                        未找到符合条件的记录
                      </td>
                    </tr>
                  ) : (
                    pageItems.map((item) => {
                      const id = getItemId(item);
                      const label = getItemLabel(item);
                      const selected = activeIdSet.has(id);
                      return (
                        <tr
                          key={id}
                          className={cn(
                            "cursor-pointer transition-colors hover:bg-muted/40",
                            selected && "bg-primary/5",
                          )}
                          onClick={() => toggleItem(id)}
                        >
                          <td
                            className="px-3 py-2.5 text-center"
                            onClick={(event) => event.stopPropagation()}
                          >
                            {mode === "multi" ? (
                              <Checkbox
                                aria-label={`选择 ${label}`}
                                checked={selected}
                                onCheckedChange={() => toggleItem(id)}
                              />
                            ) : (
                              <input
                                type="radio"
                                aria-label={`选择 ${label}`}
                                checked={selected}
                                onChange={() => toggleItem(id)}
                                className="size-4 accent-primary"
                              />
                            )}
                          </td>
                          {columns.map((col) => (
                            <td key={col.id} className={cn("px-3 py-2.5", col.className)}>
                              {col.cell(item)}
                            </td>
                          ))}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
              <span className="tabular-nums">
                第 {safePage} / {pageCount} 页
              </span>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="size-7"
                  aria-label="上一页"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="size-7"
                  aria-label="下一页"
                  disabled={safePage >= pageCount}
                  onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              closeReset();
              onOpenChange(false);
            }}
          >
            取消
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              const selected = activeIds
                .map((id) => itemMap.get(id))
                .filter((item): item is T => item !== undefined);
              onConfirm(selected);
              closeReset();
              onOpenChange(false);
            }}
          >
            {confirmLabel}
            {activeIds.length > 0 ? `（${activeIds.length}）` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
