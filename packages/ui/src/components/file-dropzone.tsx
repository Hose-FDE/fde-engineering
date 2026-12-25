"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { Eye, FileText, RotateCw, Trash2, UploadCloud } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { Progress } from "@fde/ui/components/progress";
import { StatusPill } from "@fde/ui/components/status-pill";
import { formatFileSize, validateUploadFile } from "@fde/ui/lib/files";
import type { AttachmentRecord } from "@fde/ui/lib/files";
import { cn } from "@fde/ui/lib/utils";

export type { AttachmentRecord };

const statusMeta = {
  pending: { label: "待上传", tone: "neutral" },
  uploading: { label: "上传中", tone: "warning" },
  uploaded: { label: "已上传", tone: "success" },
  error: { label: "失败", tone: "error" },
} as const;

/**
 * 通用拖拽上传区域（仅负责选择与前置校验，真实上传由业务回调执行）。
 */
export function FileDropzone({
  onFilesSelected,
  onValidationError,
  acceptExtensions,
  maxBytes = 20 * 1024 * 1024,
  maxFiles = 10,
  multiple = true,
  disabled = false,
  title = "点击或拖拽文件到此区域上传",
  hint,
  className,
}: {
  onFilesSelected: (files: File[]) => void;
  onValidationError?: (errors: string[]) => void;
  acceptExtensions?: readonly string[];
  maxBytes?: number;
  maxFiles?: number;
  multiple?: boolean;
  disabled?: boolean;
  title?: string;
  hint?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const acceptAttr = acceptExtensions?.join(",");
  const defaultHint =
    hint ??
    `单文件不超过 ${formatFileSize(maxBytes)}${
      acceptExtensions?.length ? ` · 支持 ${acceptExtensions.join(" / ")}` : ""
    }`;

  const processFiles = (list: FileList | null) => {
    if (!list || disabled) return;
    const incoming = Array.from(list).slice(0, maxFiles);
    const valid: File[] = [];
    const errors: string[] = [];
    if (list.length > maxFiles) {
      errors.push(`单次最多选择 ${maxFiles} 个文件，已截取前 ${maxFiles} 个`);
    }
    for (const file of incoming) {
      const check = validateUploadFile(file, { maxBytes, acceptExtensions });
      if (check.ok) valid.push(file);
      else errors.push(check.error);
    }
    if (errors.length > 0) onValidationError?.(errors);
    if (valid.length > 0) onFilesSelected(valid);
  };

  const handleDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setDragging(false);
    processFiles(event.dataTransfer.files);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    processFiles(event.target.files);
    event.target.value = "";
  };

  return (
    <div data-slot="file-dropzone" className={className}>
      <input
        ref={inputRef}
        type="file"
        accept={acceptAttr}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={handleChange}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed bg-muted/25 px-4 py-6 text-center transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          dragging && "border-primary bg-primary/10",
        )}
      >
        <UploadCloud className="size-6 text-primary" aria-hidden="true" />
        <span className="text-xs font-medium text-foreground">{title}</span>
        <span className="text-[11px] text-muted-foreground">{defaultHint}</span>
      </button>
    </div>
  );
}

/**
 * 附件列表区块：展示文件大小、上传状态与进度、预览/重试/移除操作。
 */
export function AttachmentList({
  items,
  onPreview,
  onRetry,
  onRemove,
  emptyText = "暂无已上传附件",
  className,
}: {
  items: readonly AttachmentRecord[];
  onPreview?: (item: AttachmentRecord) => void;
  onRetry?: (item: AttachmentRecord) => void;
  onRemove?: (item: AttachmentRecord) => void;
  emptyText?: string;
  className?: string;
}) {
  if (items.length === 0) {
    return (
      <p
        data-slot="attachment-list"
        className={cn(
          "rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground",
          className,
        )}
      >
        {emptyText}
      </p>
    );
  }

  return (
    <ul data-slot="attachment-list" aria-label="附件列表" className={cn("space-y-2", className)}>
      {items.map((item) => {
        const meta = statusMeta[item.status];
        return (
          <li
            key={item.id}
            className="flex flex-col gap-2 rounded-lg border bg-card px-3 py-2.5 text-xs"
          >
            <div className="flex items-center gap-2.5">
              <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">{item.name}</p>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  {formatFileSize(item.sizeBytes)}
                  {item.error ? ` · ${item.error}` : ""}
                </p>
              </div>
              <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
              <div className="flex shrink-0 items-center gap-0.5">
                {onPreview && item.url && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`预览 ${item.name}`}
                    onClick={() => onPreview(item)}
                  >
                    <Eye className="size-3.5" />
                  </Button>
                )}
                {onRetry && item.status === "error" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`重试上传 ${item.name}`}
                    onClick={() => onRetry(item)}
                  >
                    <RotateCw className="size-3.5" />
                  </Button>
                )}
                {onRemove && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`移除 ${item.name}`}
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => onRemove(item)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>
            {item.status === "uploading" && typeof item.progress === "number" && (
              <Progress
                value={item.progress}
                className="h-1.5"
                aria-label={`${item.name} 上传进度`}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
