"use client";

import { useCallback, useSyncExternalStore } from "react";
import { readOverlayParam, writeOverlayParam } from "@fde/ui/lib/url-overlay";

const EVENT_NAME = "fde-url-overlay-change";

function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener(EVENT_NAME, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(EVENT_NAME, callback);
  };
}

/**
 * URL 驱动的覆盖层状态 Hook（适用于详情抽屉、新建/编辑弹窗）。
 * SSR 快照返回 null，无需额外包裹 Suspense；打开默认 pushState（支持后退关闭），
 * 关闭默认 replaceState（分享链接直达时按 Escape 不会跳出当前站点）。
 */
export function useUrlOverlay(key: string) {
  const value = useSyncExternalStore(
    subscribe,
    () => readOverlayParam(window.location.search, key),
    () => null,
  );

  const open = useCallback(
    (nextValue: string, options?: { replace?: boolean }) => {
      const nextUrl = writeOverlayParam(window.location.href, key, nextValue);
      if (options?.replace) {
        window.history.replaceState(null, "", nextUrl);
      } else {
        window.history.pushState(null, "", nextUrl);
      }
      window.dispatchEvent(new Event(EVENT_NAME));
    },
    [key],
  );

  const close = useCallback(() => {
    const nextUrl = writeOverlayParam(window.location.href, key, null);
    window.history.replaceState(null, "", nextUrl);
    window.dispatchEvent(new Event(EVENT_NAME));
  }, [key]);

  return { value, open, close } as const;
}
