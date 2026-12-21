"use client";

import { AsyncState } from "@fde/ui/components/async-state";

export default function RouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="rounded-xl border bg-white" aria-label="页面加载出错">
      <AsyncState state="error" onRetry={reset} />
    </section>
  );
}
