"use client";

import { useCallback, useSyncExternalStore } from "react";
import { readListUrlParams, writeListUrlParams } from "@fde/ui/lib/list-url-state";
import type { ListUrlParams } from "@fde/ui/lib/list-url-state";

const EVENT_NAME = "fde-list-url-change";

function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener(EVENT_NAME, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(EVENT_NAME, callback);
  };
}

export function useListUrlState(defaults: { status?: string; pageSize?: number } = {}) {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
  const state = readListUrlParams(search, defaults);
  const defaultStatus = defaults.status;
  const defaultPageSize = defaults.pageSize;

  const update = useCallback(
    (patch: Partial<ListUrlParams>) => {
      const nextUrl = writeListUrlParams(window.location.href, patch, {
        status: defaultStatus,
        pageSize: defaultPageSize,
      });
      window.history.replaceState(null, "", nextUrl);
      window.dispatchEvent(new Event(EVENT_NAME));
    },
    [defaultStatus, defaultPageSize],
  );

  return { state, update } as const;
}
