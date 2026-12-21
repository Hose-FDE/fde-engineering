import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@fde/ui/components/button";

export default function NotFound() {
  return (
    <section
      role="status"
      className="flex min-h-80 flex-col items-center justify-center rounded-xl border bg-white px-6 py-12 text-center"
    >
      <div className="mb-4 rounded-2xl bg-muted p-4 text-muted-foreground">
        <FileQuestion className="size-6" />
      </div>
      <h1 className="text-base font-semibold">页面不存在</h1>
      <p className="mt-2 text-sm text-muted-foreground">请检查访问地址，或返回审核记录列表。</p>
      <Button asChild variant="outline" className="mt-5">
        <Link href="/reviews">返回审核记录</Link>
      </Button>
    </section>
  );
}
