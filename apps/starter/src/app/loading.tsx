import { AsyncState } from "@fde/ui/components/async-state";

export default function RouteLoading() {
  return (
    <section className="rounded-xl border bg-white" aria-label="页面加载中">
      <AsyncState state="loading" />
    </section>
  );
}
