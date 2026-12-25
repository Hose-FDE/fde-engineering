"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { ArrowRightLeft, GripVertical } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@fde/ui/components/dropdown-menu";
import { cn } from "@fde/ui/lib/utils";

export type KanbanColumnDef<C extends string = string> = {
  id: C;
  title: string;
  dotClass?: string;
  description?: string;
};

/**
 * 状态分列看板视图组件。
 * 同时支持 HTML5 拖拽换列与键盘/无障碍快捷流转菜单。
 */
export function KanbanBoard<T, C extends string = string>({
  columns,
  items,
  getItemId,
  getItemColumn,
  getItemTitle,
  renderCard,
  onMoveItem,
  emptyColumnText = "暂无记录",
  className,
}: {
  columns: readonly KanbanColumnDef<C>[];
  items: readonly T[];
  getItemId: (item: T) => string;
  getItemColumn: (item: T) => C;
  getItemTitle: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  onMoveItem?: (item: T, targetColumn: C) => void;
  emptyColumnText?: string;
  className?: string;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<C | null>(null);

  const itemById = new Map(items.map((item) => [getItemId(item), item]));

  return (
    <div
      data-slot="kanban-board"
      className={cn(
        "grid gap-4",
        columns.length <= 2
          ? "grid-cols-1 md:grid-cols-2"
          : columns.length === 3
            ? "grid-cols-1 lg:grid-cols-3"
            : "grid-cols-1 md:grid-cols-2 xl:grid-cols-4",
        className,
      )}
    >
      {columns.map((column) => {
        const columnItems = items.filter((item) => getItemColumn(item) === column.id);
        const isOver = dragOverColumn === column.id;
        return (
          <section
            key={column.id}
            aria-label={`${column.title}看板列`}
            data-column-id={column.id}
            onDragOver={(event) => {
              if (!onMoveItem) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              if (dragOverColumn !== column.id) setDragOverColumn(column.id);
            }}
            onDragLeave={() => {
              if (dragOverColumn === column.id) setDragOverColumn(null);
            }}
            onDrop={(event) => {
              if (!onMoveItem) return;
              event.preventDefault();
              const droppedId = event.dataTransfer.getData("text/plain") || draggingId;
              setDragOverColumn(null);
              setDraggingId(null);
              if (!droppedId) return;
              const target = itemById.get(droppedId);
              if (target && getItemColumn(target) !== column.id) {
                onMoveItem(target, column.id);
              }
            }}
            className={cn(
              "flex min-h-[260px] flex-col rounded-xl border bg-muted/30 p-3 transition-colors",
              isOver && "border-primary bg-primary/5 ring-2 ring-primary/20",
            )}
          >
            <header className="mb-3 flex items-center justify-between gap-2 px-1">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn("size-2 shrink-0 rounded-full bg-slate-400", column.dotClass)}
                />
                <h3 className="truncate text-sm font-semibold text-foreground">{column.title}</h3>
              </div>
              <span className="rounded-md bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums shadow-xs">
                {columnItems.length}
              </span>
            </header>
            {column.description && (
              <p className="mb-2 px-1 text-[11px] text-muted-foreground">{column.description}</p>
            )}
            <div className="flex flex-1 flex-col gap-2.5">
              {columnItems.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed bg-background/40 px-3 py-8 text-xs text-muted-foreground">
                  {emptyColumnText}
                </div>
              ) : (
                columnItems.map((item) => {
                  const id = getItemId(item);
                  const title = getItemTitle(item);
                  const currentColumn = getItemColumn(item);
                  const targetColumns = columns.filter((col) => col.id !== currentColumn);
                  return (
                    <article
                      key={id}
                      draggable={Boolean(onMoveItem)}
                      onDragStart={(event) => {
                        if (!onMoveItem) return;
                        setDraggingId(id);
                        event.dataTransfer.setData("text/plain", id);
                        event.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverColumn(null);
                      }}
                      className={cn(
                        "group rounded-xl border bg-card p-3.5 text-card-foreground shadow-xs transition-all hover:border-primary/40",
                        onMoveItem && "cursor-grab active:cursor-grabbing",
                        draggingId === id && "opacity-50 ring-2 ring-primary/30",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">{renderCard(item)}</div>
                        {onMoveItem && targetColumns.length > 0 && (
                          <div className="flex shrink-0 items-center gap-0.5">
                            <GripVertical
                              aria-hidden="true"
                              className="size-3.5 text-muted-foreground/50 group-hover:text-muted-foreground"
                            />
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  className="size-6 text-muted-foreground hover:text-foreground"
                                  aria-label={`移动 ${title}`}
                                >
                                  <ArrowRightLeft className="size-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-40">
                                <DropdownMenuLabel className="text-xs">流转至</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {targetColumns.map((target) => (
                                  <DropdownMenuItem
                                    key={target.id}
                                    onSelect={() => onMoveItem(item, target.id)}
                                  >
                                    <span
                                      aria-hidden="true"
                                      className={cn(
                                        "mr-2 size-2 rounded-full bg-slate-400",
                                        target.dotClass,
                                      )}
                                    />
                                    {target.title}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
