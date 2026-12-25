import type { ReactNode } from "react";
import { cn } from "@fde/ui/lib/utils";

export function DetailHighlightCard({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div data-slot="detail-highlight-card" className={cn("rounded-xl bg-muted p-5", className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-2 text-3xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-1.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function DetailSection({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section data-slot="detail-section" className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export type DescriptionItem = {
  id: string;
  label: string;
  value: ReactNode;
  span?: "full" | "half";
};

export function DescriptionList({
  items,
  columns = 1,
  className,
}: {
  items: DescriptionItem[];
  columns?: 1 | 2;
  className?: string;
}) {
  return (
    <dl
      data-slot="description-list"
      className={cn(
        "gap-5 text-sm",
        columns === 2 ? "grid sm:grid-cols-2" : "space-y-5",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.id} className={cn(columns === 2 && item.span === "full" && "sm:col-span-2")}>
          <dt className="mb-1.5 text-xs text-muted-foreground">{item.label}</dt>
          <dd className="break-words leading-6">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
