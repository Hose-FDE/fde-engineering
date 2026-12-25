"use client";

import { useState } from "react";
import { Download, ExternalLink, FileQuestion, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@fde/ui/components/dialog";
import { formatFileSize, isPreviewableImage, isPreviewablePdf } from "@fde/ui/lib/files";

export type PreviewFileInfo = {
  name: string;
  url: string;
  mimeType?: string;
  sizeBytes?: number;
};

/**
 * 通用附件在线预览弹窗（基于统一 Dialog size="xl"）。
 * 支持图片缩放、PDF 内嵌渲染、不支持格式回退下载与新窗口打开。
 */
export function FilePreviewDialog({
  file,
  open,
  onOpenChange,
}: {
  file: PreviewFileInfo | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [zoom, setZoom] = useState(1);

  const isImage = file ? isPreviewableImage(file.name, file.mimeType) : false;
  const isPdf = file ? isPreviewablePdf(file.name, file.mimeType) : false;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setZoom(1);
        onOpenChange(next);
      }}
    >
      <DialogContent size="xl" className="h-[84dvh]">
        <DialogHeader>
          <DialogTitle className="truncate">{file?.name ?? "附件预览"}</DialogTitle>
          <DialogDescription>
            {file?.sizeBytes ? `文件大小 ${formatFileSize(file.sizeBytes)}` : "原件在线预览"}
            {file?.mimeType ? ` · ${file.mimeType}` : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-muted/40 p-3">
          {!file ? null : isPdf ? (
            <iframe
              src={file.url}
              title={file.name}
              className="h-full w-full rounded-lg border bg-background"
            />
          ) : isImage ? (
            <div className="flex min-h-full min-w-full items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={file.url}
                alt={file.name}
                style={{ transform: `scale(${zoom})` }}
                className="max-h-full max-w-full rounded-lg bg-background object-contain shadow transition-transform duration-150"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-8 py-10 text-center">
              <FileQuestion className="size-8 text-muted-foreground" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-medium">当前格式暂不支持在线预览</p>
                <p className="text-xs text-muted-foreground">请新窗口打开或下载后在本地查看。</p>
              </div>
            </div>
          )}
        </div>
        <DialogFooter className="items-center sm:justify-between">
          <div className="flex items-center gap-1">
            {isImage && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="缩小"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                >
                  <ZoomOut className="size-3.5" />
                </Button>
                <span className="w-12 text-center text-xs text-muted-foreground tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="放大"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                >
                  <ZoomIn className="size-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setZoom(1)}>
                  <RotateCcw className="size-3.5" />
                  重置
                </Button>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {file && (
              <>
                <Button variant="outline" size="sm" asChild>
                  <a href={file.url} target="_blank" rel="noreferrer">
                    <ExternalLink className="size-3.5" />
                    新窗口打开
                  </a>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a href={file.url} download={file.name}>
                    <Download className="size-3.5" />
                    下载
                  </a>
                </Button>
              </>
            )}
            <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
              关闭
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
