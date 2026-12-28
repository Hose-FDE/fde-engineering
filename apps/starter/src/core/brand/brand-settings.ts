import { z } from "zod";

export const BRAND_STORAGE_KEY = "fde.settings.brand.v1";
export const MAX_BRAND_IMAGE_URL_LENGTH = 700_000;
export const MAX_BRAND_IMAGE_BYTES = 512 * 1024;

declare global {
  interface Window {
    __FDE_OFFLINE_ASSETS__?: Readonly<Record<string, string>>;
  }
}

/** 在离线单文件预览中将站内静态资源路径映射为内联 data URL；Next.js 环境下原样返回。 */
export function resolveOfflineAssetUrl(url: string): string {
  if (typeof window === "undefined") return url;
  return window.__FDE_OFFLINE_ASSETS__?.[url] ?? url;
}

export function isValidBrandImageUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value || value.length > MAX_BRAND_IMAGE_URL_LENGTH) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  if (/^https?:\/\//i.test(value)) {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  }
  return /^data:image\/(png|jpe?g|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon);base64,/i.test(
    value,
  );
}

const optionalLogoUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || isValidBrandImageUrl(value),
    "请输入有效的图片地址（留空则继承默认 Logo）",
  );

export const brandSettingsSchema = z.object({
  tenantName: z.string().trim().min(2, "租户名称至少 2 个字").max(40, "租户名称最多 40 个字"),
  logoUrl: z
    .string()
    .trim()
    .refine(isValidBrandImageUrl, "请输入有效的图片地址（站内路径、http/https 或上传图片）"),
  logoDarkUrl: optionalLogoUrlSchema.default(""),
  logoCollapsedUrl: optionalLogoUrlSchema.default(""),
  logoCollapsedDarkUrl: optionalLogoUrlSchema.default(""),
  tabTitle: z
    .string()
    .trim()
    .min(2, "浏览器标签页名称至少 2 个字")
    .max(60, "浏览器标签页名称最多 60 个字"),
  faviconUrl: z
    .string()
    .trim()
    .refine(isValidBrandImageUrl, "请输入有效的图标地址（站内路径、http/https 或上传图标）"),
  watermarkEnabled: z.boolean().default(false),
  watermarkText: z.string().trim().max(40, "水印文字最多 40 个字").default(""),
});

export type BrandSettings = z.infer<typeof brandSettingsSchema>;

export const DEFAULT_BRAND_SETTINGS: BrandSettings = {
  tenantName: "合思FDE",
  logoUrl: "/branding/hecai-logo-square.jpg",
  logoDarkUrl: "",
  logoCollapsedUrl: "",
  logoCollapsedDarkUrl: "",
  tabTitle: "合思企业工作台",
  faviconUrl: "/branding/hecai-logo-square.jpg",
  watermarkEnabled: false,
  watermarkText: "",
};

/** 根据当前色彩模式与侧栏折叠态解析实际展示的 Logo URL。 */
export function resolveBrandLogo(
  brand: BrandSettings,
  options: { isDark: boolean; collapsed: boolean },
): string {
  let raw = brand.logoUrl;
  if (options.collapsed) {
    if (options.isDark) {
      raw =
        brand.logoCollapsedDarkUrl || brand.logoCollapsedUrl || brand.logoDarkUrl || brand.logoUrl;
    } else {
      raw = brand.logoCollapsedUrl || brand.logoUrl;
    }
  } else if (options.isDark) {
    raw = brand.logoDarkUrl || brand.logoUrl;
  }
  return resolveOfflineAssetUrl(raw);
}

export function parseBrandSettings(raw: string): BrandSettings {
  try {
    const parsed = brandSettingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_BRAND_SETTINGS;
  } catch {
    return DEFAULT_BRAND_SETTINGS;
  }
}

export function composeDocumentTitle(tabTitle: string): string {
  return tabTitle.trim() || DEFAULT_BRAND_SETTINGS.tabTitle;
}
