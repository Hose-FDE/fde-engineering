"use client";

import { useId, useRef, useState } from "react";
import { Popover } from "radix-ui";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { cn } from "@fde/ui/lib/utils";

export type ChoiceOption = { value: string; label: string; group?: string; keywords?: string };

/** 按组名首次出现顺序归并选项，避免未排序数据产生重复分组标题。 */
function groupOptions(options: ChoiceOption[]): ChoiceOption[] {
  const ungrouped: ChoiceOption[] = [];
  const groups = new Map<string, ChoiceOption[]>();
  for (const option of options) {
    if (!option.group) {
      ungrouped.push(option);
      continue;
    }
    const bucket = groups.get(option.group);
    if (bucket) bucket.push(option);
    else groups.set(option.group, [option]);
  }
  return [...ungrouped, ...Array.from(groups.values(), (items) => items).flat()];
}

/** 从工作台 ChoiceSelect 提炼的搜索、分组、键盘交互契约；不依赖具体业务数据。 */
export function ChoiceSelect({
  options,
  value,
  onValueChange,
  label,
  placeholder = "请选择",
}: {
  options: ChoiceOption[];
  value: string;
  onValueChange: (value: string) => void;
  label: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const filtered = groupOptions(
    options.filter((item) =>
      `${item.label} ${item.group ?? ""} ${item.keywords ?? ""}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
    ),
  );
  const moveActive = (next: number) => {
    setActive(next);
    document.getElementById(`${id}-option-${next}`)?.scrollIntoView({ block: "nearest" });
  };
  const choose = (next: string) => {
    onValueChange(next);
    setOpen(false);
  };
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setQuery("");
          setActive(0);
        }
      }}
    >
      <Popover.Trigger asChild>
        <Button
          type="button"
          variant="outline"
          className="min-w-48 justify-between font-normal"
          aria-label={label}
        >
          {options.find((item) => item.value === value)?.label ?? placeholder}
          <ChevronsUpDown className="size-3.5 text-muted-foreground" />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          align="start"
          className="z-50 w-72 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
        >
          <div className="flex items-center gap-2 border-b px-2 py-2">
            <Search className="size-4 text-muted-foreground" />
            <input
              ref={input}
              role="combobox"
              aria-autocomplete="list"
              aria-label={`搜索${label}`}
              aria-expanded={open}
              aria-controls={`${id}-options`}
              aria-activedescendant={filtered[active] ? `${id}-option-${active}` : undefined}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              placeholder="搜索选项…"
              className="w-full bg-transparent text-sm outline-none"
              onKeyDown={(event) => {
                if (filtered.length === 0) return;
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  const next = Math.max(
                    0,
                    Math.min(filtered.length - 1, active + (event.key === "ArrowDown" ? 1 : -1)),
                  );
                  moveActive(next);
                } else if (event.key === "Home") {
                  event.preventDefault();
                  moveActive(0);
                } else if (event.key === "End") {
                  event.preventDefault();
                  moveActive(filtered.length - 1);
                } else if (event.key === "Enter" && filtered[active]) {
                  event.preventDefault();
                  choose(filtered[active].value);
                }
              }}
            />
          </div>
          <div
            id={`${id}-options`}
            role="listbox"
            aria-label={`${label}选项`}
            className="max-h-64 overflow-auto py-1"
          >
            {filtered.length === 0 && (
              <p role="status" className="p-5 text-center text-xs text-muted-foreground">
                没有匹配选项
              </p>
            )}
            {filtered.map((item, index) => (
              <div key={item.value}>
                {item.group && (index === 0 || filtered[index - 1].group !== item.group) && (
                  <p
                    role="presentation"
                    className="px-2 py-1.5 text-[10px] font-medium text-muted-foreground"
                  >
                    {item.group}
                  </p>
                )}
                <button
                  id={`${id}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={value === item.value}
                  tabIndex={-1}
                  onMouseEnter={() => setActive(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(item.value)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm",
                    active === index && "bg-accent text-accent-foreground",
                  )}
                >
                  {item.label}
                  {value === item.value && <Check className="size-4" />}
                </button>
              </div>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
