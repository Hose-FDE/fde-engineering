import type { ComponentType } from "react";
import { cn } from "@fde/ui/lib/utils";

export type MetricTone = "primary" | "warning" | "success" | "accent" | "neutral";

export type MetricItem = {
  id: string;
  label: string;
  value: string;
  detail?: string;
  icon?: ComponentType<{ className?: string }>;
  tone?: MetricTone;
  compactValue?: boolean;
};

const iconTones: Record<MetricTone, string> = {
  primary: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300",
  warning: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300",
  success: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300",
  accent: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300",
  neutral: "bg-muted text-muted-foreground",
};

/** 通用指标摘要网格区块；默认采用紧凑横向条带以保留首屏数据空间。 */
export function MetricGrid({
  items,
  variant = "compact",
  className,
}: {
  items: MetricItem[];
  variant?: "compact" | "expanded";
  className?: string;
}) {
  if (variant === "expanded") {
    return (
      <div
        data-slot="metric-grid"
        className={cn("grid grid-cols-2 gap-3 xl:grid-cols-4", className)}
      >
        {items.map(({ id, label, value, detail, icon: Icon, tone = "neutral", compactValue }) => (
          <article
            key={id}
            className="rounded-xl border bg-card p-[var(--card-padding,1rem)] text-card-foreground shadow-[0_1px_2px_#192d4b05]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">{label}</p>
              {Icon && (
                <span className={cn("shrink-0 rounded-lg p-1.5", iconTones[tone])}>
                  <Icon className="size-3.5" />
                </span>
              )}
            </div>
            <p
              className={cn(
                "mt-2.5 font-semibold tracking-tight tabular-nums",
                compactValue ? "text-base sm:text-xl" : "text-2xl",
              )}
            >
              {value}
            </p>
            {detail && <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>}
          </article>
        ))}
      </div>
    );
  }

  return (
    <div
      data-slot="metric-grid"
      data-variant="compact"
      className={cn("grid grid-cols-2 gap-2.5 xl:grid-cols-4", className)}
    >
      {items.map(({ id, label, value, detail, icon: Icon, tone = "neutral", compactValue }) => (
        <article
          key={id}
          title={detail}
          className="flex items-center justify-between gap-2.5 rounded-lg border bg-card px-3.5 py-2.5 text-card-foreground shadow-[0_1px_2px_#192d4b05]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {Icon && (
              <span className={cn("shrink-0 rounded-md p-1.5", iconTones[tone])}>
                <Icon className="size-4" />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[11px] leading-4 text-muted-foreground">{label}</p>
              <p
                className={cn(
                  "truncate leading-6 font-semibold tracking-tight tabular-nums",
                  compactValue ? "text-sm sm:text-base" : "text-lg",
                )}
              >
                {value}
              </p>
            </div>
          </div>
          {detail && (
            <span className="hidden max-w-[11ch] truncate text-right text-[10px] text-muted-foreground 2xl:inline">
              {detail}
            </span>
          )}
        </article>
      ))}
    </div>
  );
}
