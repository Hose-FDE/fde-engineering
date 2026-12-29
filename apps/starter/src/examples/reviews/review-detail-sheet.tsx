"use client";

import { Button } from "@fde/ui/components/button";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import {
  DescriptionList,
  DetailHighlightCard,
  DetailSection,
} from "@fde/ui/components/detail-section";
import { Separator } from "@fde/ui/components/separator";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@fde/ui/components/sheet";
import { StatusPill } from "@fde/ui/components/status-pill";
import { ExtensionSlot } from "@/core/extensions/extension-runtime";
import { formatAmount, statuses } from "./domain";
import type { Review, ReviewStatus } from "./domain";
import "./slots";

export function ReviewDetailSheet({
  record,
  onClose,
  onEdit,
  onUpdateStatus,
}: {
  record?: Review;
  onClose: () => void;
  onEdit: (record: Review) => void;
  onUpdateStatus: (record: Review, status: ReviewStatus, noteAppend?: string) => void;
}) {
  return (
    <Sheet
      open={!!record}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent size="md">
        <SheetHeader>
          <SheetTitle>{record?.customer}</SheetTitle>
          <SheetDescription>{record?.id} · 审核记录详情</SheetDescription>
        </SheetHeader>
        {record && (
          <SheetBody>
            <div className="flex items-center justify-between gap-2">
              <StatusPill tone={statuses[record.status].tone}>
                {statuses[record.status].label}
              </StatusPill>
              <Button type="button" size="sm" variant="outline" onClick={() => onEdit(record)}>
                编辑记录
              </Button>
            </div>
            <DetailHighlightCard label="审核金额" value={formatAmount(record.amountCents)} />
            <DetailSection title="基础信息">
              <DescriptionList
                columns={2}
                items={[
                  { id: "subject", label: "审核事项", value: record.subject, span: "full" },
                  { id: "owner", label: "负责人", value: record.owner },
                  {
                    id: "note",
                    label: "备注",
                    value: record.note || "暂无备注",
                    span: "full",
                  },
                  {
                    id: "createdAt",
                    label: "创建时间 · 上海时区",
                    value: <DateTimeText value={record.createdAt} />,
                  },
                  {
                    id: "updatedAt",
                    label: "最近更新",
                    value: <DateTimeText value={record.updatedAt} />,
                  },
                ]}
              />
            </DetailSection>
            <Separator />
            <ExtensionSlot name="reviews.detail.sections" context={{ record, onUpdateStatus }} />
          </SheetBody>
        )}
      </SheetContent>
    </Sheet>
  );
}
