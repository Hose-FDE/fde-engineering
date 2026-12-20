import { FileSearch, LockKeyhole, TriangleAlert } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { Skeleton } from "@fde/ui/components/skeleton";

export function AsyncState({
  state,
  onRetry,
}: {
  state: "empty" | "error" | "forbidden" | "loading";
  onRetry?: () => void;
}) {
  if (state === "loading")
    return (
      <div role="status" className="space-y-5 p-8">
        <span className="sr-only">正在加载记录</span>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex gap-5">
            <Skeleton className="h-10 w-2/5" />
            <Skeleton className="h-10 w-1/5" />
            <Skeleton className="h-10 flex-1" />
          </div>
        ))}
      </div>
    );
  const content = {
    empty: {
      icon: FileSearch,
      title: "没有找到匹配记录",
      description: "试试调整搜索词、状态或日期范围。",
      action: "清除筛选",
    },
    error: {
      icon: TriangleAlert,
      title: "记录加载失败",
      description: "这是失败状态演示。实际项目请保留筛选条件并提供重试。",
      action: "重新加载",
    },
    forbidden: {
      icon: LockKeyhole,
      title: "暂无查看权限",
      description: "这是权限状态演示。实际项目应由服务端校验访问权限。",
      action: "返回演示列表",
    },
  }[state];
  const Icon = content.icon;
  return (
    <div
      role="status"
      className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center"
    >
      <div className="mb-4 rounded-2xl bg-muted p-4 text-muted-foreground">
        <Icon className="size-6" />
      </div>
      <h3 className="text-sm font-semibold">{content.title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{content.description}</p>
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          {content.action}
        </Button>
      )}
    </div>
  );
}
