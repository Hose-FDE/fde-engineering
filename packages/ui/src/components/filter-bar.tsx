import type { ReactNode } from "react";

export function FilterBar({ children, summary }: { children: ReactNode; summary?: ReactNode }) {
  return (
    <div className="space-y-1.5 border-b px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      {summary && (
        <div className="text-[11px] text-muted-foreground" aria-live="polite">
          {summary}
        </div>
      )}
    </div>
  );
}
