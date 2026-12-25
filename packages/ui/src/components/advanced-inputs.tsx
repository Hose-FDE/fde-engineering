"use client";

import { useMemo, useState } from "react";
import { Popover } from "radix-ui";
import {
  Check,
  ChevronRight,
  ChevronsUpDown,
  Eye,
  EyeOff,
  ListFilter,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@fde/ui/components/badge";
import { Button } from "@fde/ui/components/button";
import { Checkbox } from "@fde/ui/components/checkbox";
import { Input } from "@fde/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@fde/ui/components/select";
import { FILTER_OPERATORS, isValueOptionalOperator } from "@fde/ui/lib/filter-rules";
import type { FilterFieldDef, FilterOperator, FilterRule } from "@fde/ui/lib/filter-rules";
import { cn } from "@fde/ui/lib/utils";

/** 带显隐切换的密码输入框。 */
export function PasswordInput({
  className,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn("pr-9", className)} />
      <button
        type="button"
        aria-label={visible ? "隐藏密码" : "显示密码"}
        onClick={() => setVisible((prev) => !prev)}
        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export type MultiSelectOption = {
  value: string;
  label: string;
  tone?: "default" | "primary" | "success" | "warning";
};

/** 可搜索多选标签下拉器。 */
export function MultiSelect({
  options,
  value,
  onValueChange,
  label = "多选",
  placeholder = "请选择",
  className,
}: {
  options: MultiSelectOption[];
  value: string[];
  onValueChange: (next: string[]) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("zh-CN");
    if (!q) return options;
    return options.filter((opt) => opt.label.toLocaleLowerCase("zh-CN").includes(q));
  }, [options, query]);

  const toggle = (itemValue: string) => {
    onValueChange(
      value.includes(itemValue) ? value.filter((v) => v !== itemValue) : [...value, itemValue],
    );
  };

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setQuery("");
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "flex min-h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-transparent px-2.5 py-1.5 text-left text-sm shadow-xs transition-colors hover:bg-muted/30 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none dark:bg-input/30",
            className,
          )}
        >
          <span className="flex flex-1 flex-wrap gap-1">
            {value.length === 0 ? (
              <span className="px-0.5 text-xs text-muted-foreground">{placeholder}</span>
            ) : (
              value.map((val) => {
                const opt = options.find((item) => item.value === val);
                return (
                  <Badge key={val} variant="secondary" className="gap-1 px-1.5 py-0 text-[11px]">
                    {opt?.label ?? val}
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`移除 ${opt?.label ?? val}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggle(val);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          event.stopPropagation();
                          toggle(val);
                        }
                      }}
                      className="rounded-full p-0.5 hover:bg-foreground/10"
                    >
                      <X className="size-2.5" />
                    </span>
                  </Badge>
                );
              })
            )}
          </span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 w-72 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
        >
          <div className="flex items-center gap-2 border-b px-2 py-1.5">
            <Search className="size-3.5 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索选项…"
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>
          <div className="max-h-56 overflow-y-auto py-1" role="listbox" aria-multiselectable="true">
            {filtered.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">没有匹配选项</p>
            ) : (
              filtered.map((opt) => {
                const checked = value.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={checked}
                    onClick={() => toggle(opt.value)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground"
                  >
                    <Checkbox checked={checked} tabIndex={-1} aria-hidden="true" />
                    <span className="flex-1 truncate">{opt.label}</span>
                  </button>
                );
              })
            )}
          </div>
          {value.length > 0 && (
            <div className="flex justify-end border-t px-1 pt-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground"
                onClick={() => onValueChange([])}
              >
                清空已选
              </Button>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export type CascaderOption = {
  value: string;
  label: string;
  disabled?: boolean;
  children?: CascaderOption[];
};

function findCascaderPath(
  options: CascaderOption[],
  targetValue: string,
  trail: CascaderOption[] = [],
): CascaderOption[] | null {
  for (const node of options) {
    const nextTrail = [...trail, node];
    if (node.value === targetValue) return nextTrail;
    if (node.children?.length) {
      const found = findCascaderPath(node.children, targetValue, nextTrail);
      if (found) return found;
    }
  }
  return null;
}

/** 树形级联选择器（如选择多级部门）。支持选中任意层级并显示完整路径。 */
export function Cascader({
  options,
  value,
  onValueChange,
  label = "级联选择",
  placeholder = "请选择",
  id,
  allowSelectParent = true,
  className,
}: {
  options: CascaderOption[];
  value: string;
  onValueChange: (next: string) => void;
  label?: string;
  placeholder?: string;
  id?: string;
  allowSelectParent?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [expandedPath, setExpandedPath] = useState<string[]>([]);
  const selectedPath = useMemo(() => findCascaderPath(options, value), [options, value]);
  const displayLabel = selectedPath ? selectedPath.map((node) => node.label).join(" / ") : "";

  const columns: CascaderOption[][] = [options];
  let cursor = options;
  for (const idItem of expandedPath) {
    const matched = cursor.find((item) => item.value === idItem);
    if (matched?.children?.length) {
      columns.push(matched.children);
      cursor = matched.children;
    } else {
      break;
    }
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next && selectedPath) {
          setExpandedPath(selectedPath.slice(0, -1).map((node) => node.value));
        }
      }}
    >
      <div
        className={cn(
          "flex h-9 w-full min-w-0 items-center rounded-md border bg-background shadow-xs transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 hover:bg-accent/50 dark:border-input dark:bg-input/30",
          className,
        )}
      >
        <Popover.Trigger asChild>
          <button
            id={id}
            type="button"
            aria-label={label}
            className={cn(
              "flex h-full min-w-0 flex-1 items-center gap-2 rounded-md px-3 text-left text-xs font-normal outline-none",
              !displayLabel && "text-muted-foreground",
            )}
          >
            <span className="truncate">{displayLabel || placeholder}</span>
          </button>
        </Popover.Trigger>
        {value && (
          <button
            type="button"
            aria-label="清除选择"
            onClick={() => onValueChange("")}
            className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        )}
        <ChevronsUpDown
          aria-hidden="true"
          className="mr-2.5 ml-1 size-3.5 shrink-0 text-muted-foreground"
        />
      </div>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 flex max-w-[calc(100vw-2rem)] divide-x overflow-x-auto rounded-xl border bg-popover text-popover-foreground shadow-lg"
        >
          {columns.map((column, colIndex) => (
            <div key={colIndex} className="max-h-60 w-44 shrink-0 overflow-y-auto p-1">
              {column.map((node) => {
                const hasChildren = Boolean(node.children?.length);
                const isExpanded = expandedPath[colIndex] === node.value;
                const isSelected = value === node.value;
                return (
                  <button
                    key={node.value}
                    type="button"
                    disabled={node.disabled}
                    onMouseEnter={() => {
                      if (hasChildren) {
                        setExpandedPath([...expandedPath.slice(0, colIndex), node.value]);
                      }
                    }}
                    onClick={() => {
                      if (hasChildren) {
                        setExpandedPath([...expandedPath.slice(0, colIndex), node.value]);
                        if (allowSelectParent) {
                          onValueChange(node.value);
                        }
                      } else {
                        onValueChange(node.value);
                        setOpen(false);
                      }
                    }}
                    className={cn(
                      "flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                      isSelected
                        ? "bg-primary/10 font-medium text-primary"
                        : isExpanded
                          ? "bg-accent text-accent-foreground"
                          : "hover:bg-muted",
                      node.disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
                    <span className="flex-1 truncate">{node.label}</span>
                    {isSelected && <Check className="size-3.5 shrink-0" />}
                    {hasChildren && (
                      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** 多条件筛选面板（字段 + 运算符 + 值 + 且/或逻辑）。 */
export function FilterPopover({
  fields,
  rules,
  logic = "and",
  onChange,
  onLogicChange,
}: {
  fields: FilterFieldDef[];
  rules: FilterRule[];
  logic?: "and" | "or";
  onChange: (next: FilterRule[]) => void;
  onLogicChange?: (next: "and" | "or") => void;
}) {
  const [open, setOpen] = useState(false);
  const activeCount = rules.filter(
    (rule) => isValueOptionalOperator(rule.operator) || rule.value.trim().length > 0,
  ).length;

  const addRule = () => {
    const first = fields[0];
    if (!first) return;
    const op = FILTER_OPERATORS[first.type][0]?.value ?? "contains";
    onChange([...rules, { id: crypto.randomUUID(), field: first.id, operator: op, value: "" }]);
  };

  const updateRule = (id: string, patch: Partial<FilterRule>) => {
    onChange(rules.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)));
  };

  const removeRule = (id: string) => {
    onChange(rules.filter((rule) => rule.id !== id));
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
          <ListFilter className="size-3.5" />
          筛选条件
          {activeCount > 0 && (
            <Badge variant="secondary" className="ml-0.5 rounded px-1.5 py-0 text-[10px]">
              {activeCount}
            </Badge>
          )}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 w-[min(92vw,520px)] space-y-3 rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold">自定义筛选条件</span>
            {onLogicChange && rules.length > 1 && (
              <div className="inline-flex items-center gap-1 rounded-md border p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => onLogicChange("and")}
                  className={cn(
                    "rounded px-2 py-0.5",
                    logic === "and"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  全部满足
                </button>
                <button
                  type="button"
                  onClick={() => onLogicChange("or")}
                  className={cn(
                    "rounded px-2 py-0.5",
                    logic === "or" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                  )}
                >
                  任一满足
                </button>
              </div>
            )}
          </div>

          {rules.length === 0 ? (
            <p className="rounded-lg border border-dashed py-4 text-center text-xs text-muted-foreground">
              暂无自定义条件，点击下方按钮添加。
            </p>
          ) : (
            <div className="space-y-2">
              {rules.map((rule) => {
                const fieldDef = fields.find((item) => item.id === rule.field) ?? fields[0]!;
                const operators = FILTER_OPERATORS[fieldDef.type];
                const hideValue = isValueOptionalOperator(rule.operator);
                return (
                  <div key={rule.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <Select
                      value={rule.field}
                      onValueChange={(nextField) => {
                        const targetDef = fields.find((item) => item.id === nextField) ?? fieldDef;
                        const nextOp = FILTER_OPERATORS[targetDef.type][0]?.value ?? "contains";
                        updateRule(rule.id, { field: nextField, operator: nextOp, value: "" });
                      }}
                    >
                      <SelectTrigger className="h-8 w-28 shrink-0 text-xs" aria-label="筛选字段">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {fields.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select
                      value={rule.operator}
                      onValueChange={(nextOp) =>
                        updateRule(rule.id, { operator: nextOp as FilterOperator })
                      }
                    >
                      <SelectTrigger className="h-8 w-24 shrink-0 text-xs" aria-label="筛选条件">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {operators.map((op) => (
                          <SelectItem key={op.value} value={op.value}>
                            {op.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {!hideValue &&
                      (fieldDef.type === "select" && fieldDef.options ? (
                        <Select
                          value={rule.value}
                          onValueChange={(val) => updateRule(rule.id, { value: val })}
                        >
                          <SelectTrigger className="h-8 min-w-0 flex-1 text-xs">
                            <SelectValue placeholder="请选择" />
                          </SelectTrigger>
                          <SelectContent>
                            {fieldDef.options.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          type={fieldDef.type === "number" ? "number" : "text"}
                          value={rule.value}
                          onChange={(event) => updateRule(rule.id, { value: event.target.value })}
                          placeholder="输入条件值…"
                          className="h-8 min-w-0 flex-1 text-xs"
                        />
                      ))}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="删除条件"
                      onClick={() => removeRule(rule.id)}
                      className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between border-t pt-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              onClick={addRule}
            >
              <Plus className="size-3.5" />
              添加条件
            </Button>
            <div className="flex items-center gap-2">
              {rules.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-muted-foreground"
                  onClick={() => onChange([])}
                >
                  清空
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                className="h-7 px-3 text-xs"
                onClick={() => setOpen(false)}
              >
                完成
              </Button>
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
