"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { SetStateAction } from "react";

const eventName = "fde-storage-change";

function read(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * 浏览器偏好与演示数据；业务数据应由应用层服务管理。
 * 请保持 fallback 与 parse 引用稳定（例如定义为模块级常量），避免不必要的重算。
 */
export function useStoredValue<T>(key: string, fallback: T, parse: (raw: string) => T) {
  const subscribe = useCallback(
    (callback: () => void) => {
      const onStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === key) callback();
      };
      const onCustom = (event: Event) => {
        if ((event as CustomEvent<string>).detail === key) callback();
      };
      window.addEventListener("storage", onStorage);
      window.addEventListener(eventName, onCustom);
      return () => {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener(eventName, onCustom);
      };
    },
    [key],
  );
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const value = useMemo(() => {
    if (raw === null) return fallback;
    try {
      return parse(raw);
    } catch {
      return fallback;
    }
  }, [raw, fallback, parse]);
  const setValue = useCallback(
    (update: SetStateAction<T>) => {
      const stored = read(key);
      let current = fallback;
      if (stored !== null) {
        try {
          current = parse(stored);
        } catch {
          /* 损坏的本地缓存使用默认值。 */
        }
      }
      const next = typeof update === "function" ? (update as (previous: T) => T)(current) : update;
      // 写入失败向调用方抛出，避免把失败显示为保存成功。
      window.localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(eventName, { detail: key }));
    },
    [fallback, key, parse],
  );
  return [value, setValue] as const;
}
