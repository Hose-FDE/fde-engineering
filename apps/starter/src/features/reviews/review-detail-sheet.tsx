"use client";

import { ArrowDownToLine } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@fde/ui/components/sheet";
import { StatusPill } from "@fde/ui/components/status-pill";
import { formatAmount, statuses } from "./domain";
import type { Review } from "./domain";

export function ReviewDetailSheet({
  record,
  onClose,
  onEdit,
}: {
  record?: Review;
  onClose: () => void;
  onEdit: (record: Review) => void;
}) {
  return (
    <Sheet
      open={!!record}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b p-6">
          <p className="text-xs tracking-wider text-primary">RECORD DETAIL</p>
          <SheetTitle className="text-xl">{record?.customer}</SheetTitle>
          <SheetDescription>{record?.id} · 审核记录详情</SheetDescription>
        </SheetHeader>
        {record && (
          <div className="space-y-7 p-6">
            <div className="flex items-center justify-between">
              <StatusPill tone={statuses[record.status].tone}>
                {statuses[record.status].label}
              </StatusPill>
              <Button type="button" size="sm" variant="outline" onClick={() => onEdit(record)}>
                编辑记录
              </Button>
            </div>
            <div className="rounded-xl bg-muted p-5">
              <p className="text-xs text-muted-foreground">审核金额</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">
                {formatAmount(record.amountCents)}
              </p>
            </div>
            <dl className="space-y-5 text-sm">
              {[
                ["审核事项", record.subject],
                ["负责人", record.owner],
                ["备注", record.note || "暂无备注"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="mb-1.5 text-xs text-muted-foreground">{label}</dt>
                  <dd className="break-words leading-6">{value}</dd>
                </div>
              ))}
              <div>
                <dt className="mb-1.5 text-xs text-muted-foreground">创建时间 · 上海时区</dt>
                <dd>
                  <DateTimeText value={record.createdAt} />
                </dd>
              </div>
              <div>
                <dt className="mb-1.5 text-xs text-muted-foreground">最近更新</dt>
                <dd>
                  <DateTimeText value={record.updatedAt} />
                </dd>
              </div>
            </dl>
            <div className="flex gap-2 rounded-lg border border-dashed p-3 text-xs leading-5 text-muted-foreground">
              <ArrowDownToLine className="mt-0.5 size-4 shrink-0" />
              生产项目请在服务端接入鉴权、权限、审计和数据持久化。
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
