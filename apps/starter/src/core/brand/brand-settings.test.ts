import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_BRAND_SETTINGS,
  composeDocumentTitle,
  isValidBrandImageUrl,
  parseBrandSettings,
  resolveBrandLogo,
} from "./brand-settings.ts";

test("isValidBrandImageUrl 放行合法图片地址并拦截危险或非法格式", () => {
  assert.equal(isValidBrandImageUrl("/branding/logo.png"), true);
  assert.equal(isValidBrandImageUrl("https://cdn.example.com/logo.svg"), true);
  assert.equal(isValidBrandImageUrl("data:image/png;base64,iVBORw0KGgo="), true);
  assert.equal(isValidBrandImageUrl("data:image/svg+xml;base64,PHN2Zz4="), true);

  assert.equal(isValidBrandImageUrl(""), false);
  assert.equal(isValidBrandImageUrl("//evil.example.com/a.png"), false);
  assert.equal(isValidBrandImageUrl("javascript:alert(1)"), false);
  assert.equal(isValidBrandImageUrl("data:text/html;base64,PHNjcmlwdD4="), false);
});

test("parseBrandSettings 兼容旧版 4 字段缓存并拦截非法值", () => {
  const legacy = {
    tenantName: "星河企业云",
    logoUrl: "/branding/hecai-logo-square.jpg",
    tabTitle: "星河业务后台",
    faviconUrl: "https://cdn.example.com/favicon.png",
  };
  assert.deepEqual(parseBrandSettings(JSON.stringify(legacy)), {
    ...legacy,
    logoDarkUrl: "",
    logoCollapsedUrl: "",
    logoCollapsedDarkUrl: "",
    watermarkEnabled: false,
    watermarkText: "",
  });
  assert.deepEqual(parseBrandSettings("invalid-json"), DEFAULT_BRAND_SETTINGS);
  assert.deepEqual(
    parseBrandSettings(JSON.stringify({ ...legacy, tenantName: "A" })),
    DEFAULT_BRAND_SETTINGS,
  );
  assert.deepEqual(
    parseBrandSettings(JSON.stringify({ ...legacy, faviconUrl: "javascript:void(0)" })),
    DEFAULT_BRAND_SETTINGS,
  );
});

test("resolveBrandLogo 按深浅色与折叠态正确回退", () => {
  const brand = {
    ...DEFAULT_BRAND_SETTINGS,
    logoUrl: "/light.png",
    logoDarkUrl: "/dark.png",
    logoCollapsedUrl: "/collapsed-light.png",
    logoCollapsedDarkUrl: "/collapsed-dark.png",
  };
  assert.equal(resolveBrandLogo(brand, { isDark: false, collapsed: false }), "/light.png");
  assert.equal(resolveBrandLogo(brand, { isDark: true, collapsed: false }), "/dark.png");
  assert.equal(resolveBrandLogo(brand, { isDark: false, collapsed: true }), "/collapsed-light.png");
  assert.equal(resolveBrandLogo(brand, { isDark: true, collapsed: true }), "/collapsed-dark.png");

  const fallback = { ...DEFAULT_BRAND_SETTINGS, logoUrl: "/base.png" };
  assert.equal(resolveBrandLogo(fallback, { isDark: true, collapsed: true }), "/base.png");
});

test("composeDocumentTitle 精确返回标签页品牌名称并在空白时回退默认值", () => {
  assert.equal(composeDocumentTitle("星河业务后台"), "星河业务后台");
  assert.equal(composeDocumentTitle("  星河业务后台  "), "星河业务后台");
  assert.equal(composeDocumentTitle("  "), DEFAULT_BRAND_SETTINGS.tabTitle);
});
