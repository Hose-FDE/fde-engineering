"use client";

import { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import {
  BRAND_STORAGE_KEY,
  DEFAULT_BRAND_SETTINGS,
  brandSettingsSchema,
  composeDocumentTitle,
  parseBrandSettings,
  resolveOfflineAssetUrl,
} from "./brand-settings";
import type { BrandSettings } from "./brand-settings";

type BrandContextValue = {
  brand: BrandSettings;
  updateBrand: (next: BrandSettings) => BrandSettings;
  resetBrand: () => void;
};

const BrandContext = createContext<BrandContextValue | null>(null);

export function BrandProvider({ children }: { children: ReactNode }) {
  const [brand, setBrand] = useStoredValue<BrandSettings>(
    BRAND_STORAGE_KEY,
    DEFAULT_BRAND_SETTINGS,
    parseBrandSettings,
  );

  const updateBrand = useCallback(
    (next: BrandSettings) => {
      const parsed = brandSettingsSchema.parse(next);
      setBrand(parsed);
      return parsed;
    },
    [setBrand],
  );

  const resetBrand = useCallback(() => {
    setBrand(DEFAULT_BRAND_SETTINGS);
  }, [setBrand]);

  return (
    <BrandContext.Provider value={{ brand, updateBrand, resetBrand }}>
      {children}
    </BrandContext.Provider>
  );
}

export function useBrand(): BrandContextValue {
  const context = useContext(BrandContext);
  if (!context) {
    throw new Error("useBrand 必须在 BrandProvider 内部使用。");
  }
  return context;
}

function syncFaviconLink(rel: string, href: string) {
  let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    link.setAttribute("data-brand-favicon", "true");
    document.head.appendChild(link);
  }
  if (link.getAttribute("href") !== href) {
    link.setAttribute("href", href);
  }
}

/** 实时同步浏览器标签页标题与图标，并抵御路由切换时静态 metadata 的覆盖。 */
export function BrandHeadSync() {
  const { brand } = useBrand();

  useEffect(() => {
    const targetTitle = composeDocumentTitle(brand.tabTitle);
    const resolvedFavicon = resolveOfflineAssetUrl(brand.faviconUrl);
    const applyHead = () => {
      if (document.title !== targetTitle) {
        document.title = targetTitle;
      }
      syncFaviconLink("icon", resolvedFavicon);
      syncFaviconLink("shortcut icon", resolvedFavicon);
    };

    applyHead();

    const observer = new MutationObserver(() => {
      if (document.title !== targetTitle) {
        document.title = targetTitle;
      }
      const iconLink = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!iconLink || iconLink.getAttribute("href") !== resolvedFavicon) {
        syncFaviconLink("icon", resolvedFavicon);
      }
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [brand.tabTitle, brand.faviconUrl]);

  return null;
}

/** 全局可配置品牌水印浮层（SVG 平铺背景，不拦截鼠标事件）。 */
export function BrandWatermark({ fallbackText }: { fallbackText?: string }) {
  const { brand } = useBrand();
  const label = brand.watermarkText.trim() || fallbackText || brand.tenantName;

  const dataUrl = useMemo(() => {
    if (!brand.watermarkEnabled || !label) return "";
    const safeText = label.replace(/[<>&"']/g, (ch) => {
      if (ch === "<") return "&lt;";
      if (ch === ">") return "&gt;";
      if (ch === "&") return "&amp;";
      if (ch === '"') return "&quot;";
      return "&#39;";
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="160" viewBox="0 0 260 160"><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" transform="rotate(-22 130 80)" fill="#64748b" fill-opacity="0.11" font-family="sans-serif" font-size="14">${safeText}</text></svg>`;
    return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
  }, [brand.watermarkEnabled, label]);

  if (!brand.watermarkEnabled || !dataUrl) return null;
  return (
    <div
      aria-hidden="true"
      data-slot="brand-watermark"
      className="pointer-events-none fixed inset-0 z-40"
      style={{ backgroundImage: dataUrl, backgroundRepeat: "repeat" }}
    />
  );
}
