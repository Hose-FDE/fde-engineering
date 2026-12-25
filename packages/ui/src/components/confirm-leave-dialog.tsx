"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@fde/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@fde/ui/components/dialog";

/**
 * 表单未保存离开守卫 Hook。
 * - 当 isDirty 为 true 时注册浏览器 beforeunload 提示；
 * - guardClose 对并发关闭请求幂等去重，避免重复弹出确认框。
 */
export function useDirtyConfirm(isDirty: boolean) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const pendingActionRef = useRef<(() => void) | null>(null);
  const confirmOpenRef = useRef(false);

  useEffect(() => {
    confirmOpenRef.current = confirmOpen;
  }, [confirmOpen]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const guardClose = useCallback(
    (onProceed: () => void) => {
      if (!isDirty) {
        onProceed();
        return;
      }
      if (confirmOpenRef.current) return;
      pendingActionRef.current = onProceed;
      confirmOpenRef.current = true;
      setConfirmOpen(true);
    },
    [isDirty],
  );

  const cancelDiscard = useCallback(() => {
    pendingActionRef.current = null;
    confirmOpenRef.current = false;
    setConfirmOpen(false);
  }, []);

  const confirmDiscard = useCallback(() => {
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    confirmOpenRef.current = false;
    setConfirmOpen(false);
    action?.();
  }, []);

  return { confirmOpen, guardClose, cancelDiscard, confirmDiscard } as const;
}

export function ConfirmLeaveDialog({
  open,
  title = "放弃未保存的修改？",
  description = "当前表单有未保存的更改，离开后本次编辑内容将不会保留。",
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title?: string;
  description?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel();
      }}
    >
      <DialogContent size="sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>
            继续编辑
          </Button>
          <Button type="button" variant="destructive" size="sm" onClick={onConfirm}>
            放弃修改
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
