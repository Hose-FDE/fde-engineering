"use client";

import { useMemo, useState } from "react";
import { Popover } from "radix-ui";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { Input } from "@fde/ui/components/input";
import { Label } from "@fde/ui/components/label";
import {
  buildPresetDateRanges,
  getMonthCalendarDays,
  getTodayDateString,
  isValidDateString,
  isValidTimeString,
  parseDateParts,
  shiftMonth,
} from "@fde/ui/lib/date-utils";
import type { DatePreset } from "@fde/ui/lib/date-utils";
import { cn } from "@fde/ui/lib/utils";

const WEEK_LABELS = ["一", "二", "三", "四", "五", "六", "日"] as const;

function MonthGrid({
  year,
  month,
  todayStr,
  selectedDate,
  rangeFrom,
  rangeTo,
  hoverDate,
  onSelectDate,
  onHoverDate,
  onPrev,
  onNext,
  showPrev = true,
  showNext = true,
}: {
  year: number;
  month: number;
  todayStr: string;
  selectedDate?: string;
  rangeFrom?: string;
  rangeTo?: string;
  hoverDate?: string;
  onSelectDate: (date: string) => void;
  onHoverDate?: (date: string) => void;
  onPrev?: () => void;
  onNext?: () => void;
  showPrev?: boolean;
  showNext?: boolean;
}) {
  const cells = useMemo(
    () => getMonthCalendarDays(year, month, todayStr, 1),
    [year, month, todayStr],
  );

  const previewStart =
    rangeFrom && !rangeTo && hoverDate
      ? rangeFrom <= hoverDate
        ? rangeFrom
        : hoverDate
      : rangeFrom;
  const previewEnd =
    rangeFrom && !rangeTo && hoverDate ? (rangeFrom <= hoverDate ? hoverDate : rangeFrom) : rangeTo;

  return (
    <div className="w-[244px] space-y-2">
      <div className="flex items-center justify-between px-1">
        {showPrev ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-7"
            aria-label="上个月"
            onClick={onPrev}
          >
            <ChevronLeft className="size-4" />
          </Button>
        ) : (
          <span className="size-7" />
        )}
        <span className="text-xs font-semibold tabular-nums">
          {year} 年 {month} 月
        </span>
        {showNext ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-7"
            aria-label="下个月"
            onClick={onNext}
          >
            <ChevronRight className="size-4" />
          </Button>
        ) : (
          <span className="size-7" />
        )}
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] text-muted-foreground">
        {WEEK_LABELS.map((label) => (
          <span key={label} className="py-1">
            {label}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((cell) => {
          const isSingleSelected = selectedDate === cell.date;
          const isStart = Boolean(rangeFrom && cell.date === rangeFrom);
          const isEnd = Boolean(rangeTo && cell.date === rangeTo);
          const isInRange = Boolean(
            previewStart && previewEnd && cell.date >= previewStart && cell.date <= previewEnd,
          );
          const activeEdge = isSingleSelected || isStart || isEnd;

          return (
            <button
              key={cell.date}
              type="button"
              aria-label={cell.date}
              aria-pressed={activeEdge}
              onClick={() => onSelectDate(cell.date)}
              onMouseEnter={() => onHoverDate?.(cell.date)}
              className={cn(
                "relative flex h-8 w-full items-center justify-center text-xs tabular-nums transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ring",
                !cell.inCurrentMonth && "text-muted-foreground/40",
                isInRange && !activeEdge && "bg-primary/10 text-foreground",
                isStart && "rounded-l-md",
                isEnd && "rounded-r-md",
                !rangeFrom && !rangeTo && "rounded-md",
                activeEdge
                  ? "rounded-md bg-primary font-medium text-primary-foreground"
                  : "hover:bg-muted",
                cell.isToday &&
                  !activeEdge &&
                  "font-semibold text-primary underline underline-offset-4",
              )}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 纯日期选择器（YYYY-MM-DD）。 */
export function DatePicker({
  value,
  onChange,
  placeholder = "选择日期",
  label = "选择日期",
  id,
  disabled = false,
  className,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  label?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}) {
  const todayStr = useMemo(() => getTodayDateString(), []);
  const [open, setOpen] = useState(false);
  const initialParts = parseDateParts(value) ??
    parseDateParts(todayStr) ?? { year: 2026, month: 12 };
  const [view, setView] = useState({ year: initialParts.year, month: initialParts.month });

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          const target = parseDateParts(value) ?? parseDateParts(todayStr);
          if (target) setView({ year: target.year, month: target.month });
        }
      }}
    >
      <div
        className={cn(
          "flex h-9 w-full min-w-0 items-center rounded-md border bg-background shadow-xs transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 hover:bg-accent/50 dark:border-input dark:bg-input/30",
          disabled && "pointer-events-none opacity-50",
          className,
        )}
      >
        <Popover.Trigger asChild>
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-label={label}
            className={cn(
              "flex h-full min-w-0 flex-1 items-center gap-2 rounded-md px-3 text-left text-sm font-normal tabular-nums outline-none",
              !value && "text-muted-foreground",
            )}
          >
            <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{value || placeholder}</span>
          </button>
        </Popover.Trigger>
        {value && !disabled && (
          <button
            type="button"
            aria-label="清除日期"
            onClick={() => onChange("")}
            className="mr-1.5 flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg"
        >
          <MonthGrid
            year={view.year}
            month={view.month}
            todayStr={todayStr}
            selectedDate={value}
            onPrev={() => setView((prev) => shiftMonth(prev.year, prev.month, -1))}
            onNext={() => setView((prev) => shiftMonth(prev.year, prev.month, 1))}
            onSelectDate={(date) => {
              onChange(date);
              setOpen(false);
            }}
          />
          <div className="mt-2 flex items-center justify-between border-t pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => {
                onChange(todayStr);
                setOpen(false);
              }}
            >
              今天
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              清除
            </Button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** 双月日期范围选择器，支持动态快捷区间、开放起止及手输 YYYY-MM-DD。 */
export function DateRangePicker({
  from,
  to,
  onChange,
  presets,
  referenceDate,
  label = "日期范围",
  placeholder = "选择日期范围",
  className,
}: {
  from: string;
  to: string;
  onChange: (next: { from: string; to: string }) => void;
  presets?: DatePreset[];
  referenceDate?: string;
  label?: string;
  placeholder?: string;
  className?: string;
}) {
  const todayStr = useMemo(() => getTodayDateString(), []);
  const activeRef = referenceDate && isValidDateString(referenceDate) ? referenceDate : todayStr;
  const resolvedPresets = useMemo(
    () => presets ?? buildPresetDateRanges(activeRef),
    [presets, activeRef],
  );
  const [open, setOpen] = useState(false);
  const [hoverDate, setHoverDate] = useState("");
  const [selectingEnd, setSelectingEnd] = useState(false);
  const initialParts = parseDateParts(from) ??
    parseDateParts(to) ??
    parseDateParts(activeRef) ?? { year: 2026, month: 12 };
  const [leftView, setLeftView] = useState({ year: initialParts.year, month: initialParts.month });
  const rightView = shiftMonth(leftView.year, leftView.month, 1);

  const displayText =
    from && to ? `${from} 至 ${to}` : from ? `${from} 起` : to ? `截至 ${to}` : placeholder;
  const hasValue = Boolean(from || to);

  const handleDaySelect = (date: string) => {
    if (!selectingEnd || !from) {
      onChange({ from: date, to: "" });
      setSelectingEnd(true);
      return;
    }
    if (date < from) {
      onChange({ from: date, to: from });
    } else {
      onChange({ from, to: date });
    }
    setSelectingEnd(false);
    setHoverDate("");
  };

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setHoverDate("");
        setSelectingEnd(false);
        if (next) {
          const target = parseDateParts(from) ?? parseDateParts(to) ?? parseDateParts(activeRef);
          if (target) setLeftView({ year: target.year, month: target.month });
        }
      }}
    >
      <div
        className={cn(
          "inline-flex h-8 min-w-0 items-center rounded-md border bg-background shadow-xs transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 hover:bg-accent/50 dark:border-input dark:bg-input/30",
          className,
        )}
      >
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-label={label}
            className={cn(
              "flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-md px-2.5 text-left text-xs font-normal whitespace-nowrap tabular-nums outline-none",
              !hasValue && "text-muted-foreground",
            )}
          >
            <CalendarDays className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{displayText}</span>
          </button>
        </Popover.Trigger>
        {hasValue && (
          <button
            type="button"
            aria-label="清除日期范围"
            onClick={() => onChange({ from: "", to: "" })}
            className="mr-1 flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 max-w-[calc(100vw-2rem)] rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex flex-wrap gap-1 border-b pb-2 sm:w-24 sm:flex-col sm:border-r sm:border-b-0 sm:pr-3 sm:pb-0">
              {resolvedPresets.map((preset) => {
                const active = from === preset.from && to === preset.to;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onChange({ from: preset.from, to: preset.to });
                      setSelectingEnd(false);
                      setOpen(false);
                    }}
                    className={cn(
                      "rounded-md px-2.5 py-1.5 text-left text-xs transition-colors",
                      active
                        ? "bg-primary/10 font-medium text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 border-b pb-3">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="date-range-from" className="text-[11px] text-muted-foreground">
                    开始日期
                  </Label>
                  <Input
                    id="date-range-from"
                    type="date"
                    className="h-8 w-[132px] text-xs tabular-nums"
                    value={from}
                    onChange={(event) => onChange({ from: event.target.value, to })}
                  />
                </div>
                <span className="text-xs text-muted-foreground" aria-hidden="true">
                  —
                </span>
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="date-range-to" className="text-[11px] text-muted-foreground">
                    结束日期
                  </Label>
                  <Input
                    id="date-range-to"
                    type="date"
                    className="h-8 w-[132px] text-xs tabular-nums"
                    value={to}
                    onChange={(event) => onChange({ from, to: event.target.value })}
                  />
                </div>
              </div>
              <div className="flex gap-4">
                <MonthGrid
                  year={leftView.year}
                  month={leftView.month}
                  todayStr={activeRef}
                  rangeFrom={from}
                  rangeTo={to}
                  hoverDate={selectingEnd ? hoverDate : ""}
                  onHoverDate={setHoverDate}
                  onSelectDate={handleDaySelect}
                  onPrev={() => setLeftView((prev) => shiftMonth(prev.year, prev.month, -1))}
                  onNext={() => setLeftView((prev) => shiftMonth(prev.year, prev.month, 1))}
                  showPrev
                  showNext={false}
                />
                <div className="hidden md:block">
                  <MonthGrid
                    year={rightView.year}
                    month={rightView.month}
                    todayStr={activeRef}
                    rangeFrom={from}
                    rangeTo={to}
                    hoverDate={selectingEnd ? hoverDate : ""}
                    onHoverDate={setHoverDate}
                    onSelectDate={handleDaySelect}
                    onNext={() => setLeftView((prev) => shiftMonth(prev.year, prev.month, 1))}
                    showPrev={false}
                    showNext
                  />
                </div>
              </div>
              {from && to && from > to && (
                <p role="alert" className="text-xs text-destructive">
                  开始日期不能晚于结束日期。
                </p>
              )}
              <div className="flex items-center justify-end gap-2 border-t pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-xs text-muted-foreground"
                  onClick={() => {
                    onChange({ from: "", to: "" });
                    setSelectingEnd(false);
                  }}
                >
                  清除
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="h-7 px-3 text-xs"
                  onClick={() => setOpen(false)}
                >
                  确定
                </Button>
              </div>
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

/** 纯时间选择器（HH:mm）。 */
export function TimePicker({
  value,
  onChange,
  placeholder = "选择时间",
  label = "选择时间",
  id,
  className,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  label?: string;
  id?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [selectedHour = "09", selectedMinute = "00"] = isValidTimeString(value)
    ? value.split(":")
    : ["09", "00"];

  const setNow = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    onChange(`${hh}:${mm}`);
    setOpen(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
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
              "flex h-full min-w-0 flex-1 items-center gap-2 rounded-md px-3 text-left text-sm font-normal tabular-nums outline-none",
              !value && "text-muted-foreground",
            )}
          >
            <Clock className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{value || placeholder}</span>
          </button>
        </Popover.Trigger>
        {value && (
          <button
            type="button"
            aria-label="清除时间"
            onClick={() => onChange("")}
            className="mr-1.5 flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 w-44 rounded-xl border bg-popover p-2 text-popover-foreground shadow-lg"
        >
          <div className="grid grid-cols-2 divide-x">
            <div className="max-h-48 overflow-y-auto pr-1" role="listbox" aria-label="小时">
              {HOURS.map((hour) => (
                <button
                  key={hour}
                  type="button"
                  role="option"
                  aria-selected={selectedHour === hour}
                  onClick={() => onChange(`${hour}:${selectedMinute}`)}
                  className={cn(
                    "w-full rounded px-2 py-1 text-center text-xs tabular-nums",
                    selectedHour === hour
                      ? "bg-primary font-medium text-primary-foreground"
                      : "hover:bg-muted",
                  )}
                >
                  {hour}
                </button>
              ))}
            </div>
            <div className="max-h-48 overflow-y-auto pl-1" role="listbox" aria-label="分钟">
              {MINUTES.map((minute) => (
                <button
                  key={minute}
                  type="button"
                  role="option"
                  aria-selected={selectedMinute === minute}
                  onClick={() => onChange(`${selectedHour}:${minute}`)}
                  className={cn(
                    "w-full rounded px-2 py-1 text-center text-xs tabular-nums",
                    selectedMinute === minute
                      ? "bg-primary font-medium text-primary-foreground"
                      : "hover:bg-muted",
                  )}
                >
                  {minute}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between border-t pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={setNow}
            >
              此刻
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-7 px-2.5 text-xs"
              onClick={() => setOpen(false)}
            >
              确定
            </Button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
