import type { ReactNode } from "react";
import { cn } from "@fde/ui/lib/utils";

const widths = {
  default: "mx-auto max-w-[1680px]",
  narrow: "mx-auto max-w-5xl",
  full: "w-full",
} as const;

/**
 * 顶层路由页面的唯一标准容器；负责宽度约束、滚动归属与区块间距。
 * 约定：嵌套 Tab、子视图或抽屉内不要重复包裹 PageContainer。
 */
export function PageContainer({
  children,
  variant = "default",
  className,
}: {
  children: ReactNode;
  variant?: keyof typeof widths;
  className?: string;
}) {
  return (
    <section
      data-slot="page-container"
      data-variant={variant}
      className={cn(
        "min-w-0 w-full flex flex-col gap-[var(--page-gap,0.875rem)]",
        widths[variant],
        className,
      )}
    >
      {children}
    </section>
  );
}
