"use client";

import { useEffect, useState } from "react";
import { Button } from "@fde/ui/components/button";
import { DialogBody, DialogFooter } from "@fde/ui/components/dialog";
import { Input } from "@fde/ui/components/input";
import { Label } from "@fde/ui/components/label";
import { Textarea } from "@fde/ui/components/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@fde/ui/components/select";
import { isDirtySnapshot } from "@fde/ui/lib/dirty-guard";
import { centsToInput, reviewInputSchema, statuses } from "./domain";
import type { Review, ReviewInput } from "./domain";

export function ReviewForm({
  record,
  onSave,
  onCancel,
  onDirtyChange,
}: {
  record?: Review;
  onSave: (input: ReviewInput) => void;
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [initialValues] = useState<ReviewInput>(() =>
    record
      ? {
          customer: record.customer,
          subject: record.subject,
          owner: record.owner,
          amount: centsToInput(record.amountCents),
          status: record.status,
          note: record.note,
        }
      : { customer: "", subject: "", owner: "", amount: "", status: "pending", note: "" },
  );
  const [values, setValues] = useState<ReviewInput>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof ReviewInput, string>>>({});
  const [saveError, setSaveError] = useState("");
  const isDirty = isDirtySnapshot(initialValues, values);

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => {
      onDirtyChange?.(false);
    };
  }, [isDirty, onDirtyChange]);
  const setField = <K extends keyof ReviewInput>(field: K, value: ReviewInput[K]) =>
    setValues((previous) => ({ ...previous, [field]: value }));
  const fields = [
    { name: "customer", label: "客户名称", placeholder: "例如：星河科技", maxLength: 60 },
    { name: "subject", label: "审核事项", placeholder: "例如：平台二期交付", maxLength: 100 },
    { name: "owner", label: "负责人", placeholder: "请输入负责人姓名", maxLength: 30 },
    { name: "amount", label: "金额（元）", placeholder: "0.00", maxLength: 11 },
  ] as const;
  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        setSaveError("");
        const result = reviewInputSchema.safeParse(values);
        if (!result.success) {
          const next: Partial<Record<keyof ReviewInput, string>> = {};
          let firstInvalid: keyof ReviewInput | undefined;
          for (const issue of result.error.issues) {
            const key = issue.path[0] as keyof ReviewInput;
            firstInvalid ??= key;
            next[key] ??= issue.message;
          }
          setErrors(next);
          if (firstInvalid) document.getElementById(`review-${firstInvalid}`)?.focus();
          return;
        }
        setErrors({});
        try {
          onSave(result.data);
        } catch {
          setSaveError("保存失败：浏览器本地存储不可用。请检查设置后重试。");
        }
      }}
    >
      <DialogBody>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <div
              key={field.name}
              className={
                field.name === "subject" || field.name === "customer"
                  ? "space-y-2 sm:col-span-2"
                  : "space-y-2"
              }
            >
              <Label htmlFor={`review-${field.name}`}>
                {field.label}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </Label>
              <Input
                id={`review-${field.name}`}
                value={values[field.name]}
                onChange={(event) => setField(field.name, event.target.value)}
                placeholder={field.placeholder}
                maxLength={field.maxLength}
                inputMode={field.name === "amount" ? "decimal" : "text"}
                required
                aria-invalid={!!errors[field.name]}
                aria-describedby={errors[field.name] ? `error-${field.name}` : undefined}
              />
              {errors[field.name] && (
                <p id={`error-${field.name}`} role="alert" className="text-xs text-destructive">
                  {errors[field.name]}
                </p>
              )}
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <Label htmlFor="review-status">审核状态</Label>
          <Select
            value={values.status}
            onValueChange={(value) => {
              const parsed = reviewInputSchema.shape.status.safeParse(value);
              if (parsed.success) setField("status", parsed.data);
            }}
          >
            <SelectTrigger id="review-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(statuses).map(([value, { label }]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="review-note">
            备注<span className="text-xs font-normal text-muted-foreground">选填</span>
          </Label>
          <Textarea
            id="review-note"
            value={values.note}
            onChange={(event) => setField("note", event.target.value)}
            maxLength={500}
            placeholder="补充交付、验收或审核说明"
          />
          <p className="text-right text-[10px] text-muted-foreground">{values.note.length} / 500</p>
        </div>
        {saveError && (
          <p role="alert" className="text-sm text-destructive">
            {saveError}
          </p>
        )}
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" size="sm">
          保存记录
        </Button>
      </DialogFooter>
    </form>
  );
}
