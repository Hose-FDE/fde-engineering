"use client";

import { useMemo, useSyncExternalStore } from "react";

const ROUTE_EVENT = "fde-offline-route-change";
const OVERLAY_EVENT = "fde-url-overlay-change";
const LIST_URL_EVENT = "fde-list-url-change";

const DEFAULT_PATH = "/reviews";

function normalizePathname(raw: string): string {
  const withoutHash = raw.startsWith("#") ? raw.slice(1) : raw;
  const pathOnly = withoutHash.split("?")[0]?.split("#")[0]?.trim() ?? "";
  if (!pathOnly || pathOnly === "/") return DEFAULT_PATH;
  const withLeadingSlash = pathOnly.startsWith("/") ? pathOnly : `/${pathOnly}`;
  const trimmed = withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, "") : "/";
  if (trimmed === "/") return DEFAULT_PATH;
  if (trimmed === "/settings/contacts") return "/settings/org";
  return trimmed;
}

function parseTargetHref(href: string): { pathname: string; search: string } {
  const raw = href.trim();
  if (!raw) return { pathname: DEFAULT_PATH, search: "" };
  const withoutHashPrefix = raw.startsWith("#") ? raw.slice(1) : raw;
  const qIndex = withoutHashPrefix.indexOf("?");
  if (qIndex === -1) {
    return { pathname: normalizePathname(withoutHashPrefix), search: "" };
  }
  const pathPart = withoutHashPrefix.slice(0, qIndex);
  const queryPart = withoutHashPrefix.slice(qIndex + 1).split("#")[0] ?? "";
  return {
    pathname: normalizePathname(pathPart),
    search: queryPart ? `?${queryPart}` : "",
  };
}

export function getOfflinePathname(): string {
  if (typeof window === "undefined") return DEFAULT_PATH;
  return normalizePathname(window.location.hash);
}

export function toHashHref(href: string): string {
  const { pathname, search } = parseTargetHref(href);
  return search ? `#${pathname}${search}` : `#${pathname}`;
}

export function navigateOffline(href: string, options?: { replace?: boolean }): void {
  if (typeof window === "undefined") return;
  const previousPath = getOfflinePathname();
  const { pathname, search } = parseTargetHref(href);
  const nextUrl = `${window.location.pathname}${search}#${pathname}`;
  try {
    if (options?.replace) {
      window.history.replaceState(null, "", nextUrl);
    } else {
      window.history.pushState(null, "", nextUrl);
    }
  } catch {
    window.location.hash = `#${pathname}`;
  }
  window.dispatchEvent(new Event(ROUTE_EVENT));
  window.dispatchEvent(new Event(OVERLAY_EVENT));
  window.dispatchEvent(new Event(LIST_URL_EVENT));
  if (previousPath !== pathname) {
    window.scrollTo({ top: 0, behavior: "auto" });
  }
}

function subscribe(callback: () => void): () => void {
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  window.addEventListener(ROUTE_EVENT, callback);
  return () => {
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("popstate", callback);
    window.removeEventListener(ROUTE_EVENT, callback);
  };
}

export function usePathname(): string {
  return useSyncExternalStore(subscribe, getOfflinePathname, () => DEFAULT_PATH);
}

export function useRouter() {
  return useMemo(
    () => ({
      push: (href: string) => navigateOffline(href, { replace: false }),
      replace: (href: string) => navigateOffline(href, { replace: true }),
      back: () => {
        window.history.back();
      },
      forward: () => {
        window.history.forward();
      },
      refresh: () => {},
      prefetch: () => {},
    }),
    [],
  );
}

export function redirect(href: string): never {
  navigateOffline(href, { replace: true });
  throw new Error(`Offline redirect to ${href}`);
}
