import type { ReactNode } from "react";

export function FilterBar({ children, summary }: { children: ReactNode; summary?: ReactNode }) {
  return (
    <div className="space-y-3 border-b p-4">
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      {summary && (
        <div className="text-xs text-muted-foreground" aria-live="polite">
          {summary}
        </div>
      )}
    </div>
  );
}
