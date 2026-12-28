"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { RotateCcw, Upload, X } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { Checkbox } from "@fde/ui/components/checkbox";
import { Input } from "@fde/ui/components/input";
import { Label } from "@fde/ui/components/label";
import { PageContainer } from "@fde/ui/components/page-container";
import { PageHeader } from "@fde/ui/components/page-header";
import { isDirtySnapshot } from "@fde/ui/lib/dirty-guard";
import { useBrand } from "@/core/brand/brand-provider";
import {
  MAX_BRAND_IMAGE_BYTES,
  brandSettingsSchema,
  resolveBrandLogo,
  resolveOfflineAssetUrl,
} from "@/core/brand/brand-settings";
import type { BrandSettings } from "@/core/brand/brand-settings";

function readImageFile(
  file: File,
  onSuccess: (dataUrl: string) => void,
  onError: (message: string) => void,
) {
  if (file.size > MAX_BRAND_IMAGE_BYTES) {
    onError("图片大小不能超过 512 KB，请压缩后重新上传。");
    return;
  }
  const allowedTypes = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/svg+xml",
    "image/x-icon",
    "image/vnd.microsoft.icon",
  ]);
  if (file.type && !allowedTypes.has(file.type)) {
    onError("仅支持 PNG、JPG、WebP、GIF、SVG 或 ICO 格式图片。");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === "string") onSuccess(reader.result);
    else onError("图片读取失败，请重试。");
  };
  reader.onerror = () => onError("图片读取失败，请重试。");
  reader.readAsDataURL(file);
}

type LogoFieldKey = "logoUrl" | "logoDarkUrl" | "logoCollapsedUrl" | "logoCollapsedDarkUrl";

const LOGO_VARIANTS: {
  key: LogoFieldKey;
  label: string;
  hint: string;
  required?: boolean;
  darkBg?: boolean;
}[] = [
  { key: "logoUrl", label: "浅色 Logo（展开）", hint: "必填，默认用于浅色模式", required: true },
  {
    key: "logoDarkUrl",
    label: "深色 Logo（展开）",
    hint: "选填，留空沿用浅色 Logo",
    darkBg: true,
  },
  { key: "logoCollapsedUrl", label: "浅色折叠图标", hint: "选填，侧栏收起时使用" },
  {
    key: "logoCollapsedDarkUrl",
    label: "深色折叠图标",
    hint: "选填，深色侧栏收起时使用",
    darkBg: true,
  },
];

function LogoUploadField({
  label,
  hint,
  value,
  fallback,
  required,
  darkBg,
  error,
  onChange,
  onFileError,
}: {
  label: string;
  hint: string;
  value: string;
  fallback: string;
  required?: boolean;
  darkBg?: boolean;
  error?: string;
  onChange: (next: string) => void;
  onFileError: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewSrc = value || fallback;
  return (
    <div className="space-y-2 rounded-lg border bg-background/50 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <Label className="text-xs font-medium">
            {label}
            {required && <span className="text-destructive">*</span>}
          </Label>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>
        </div>
        {!required && value && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`清除${label}`}
            className="size-6 text-muted-foreground"
            onClick={() => onChange("")}
          >
            <X className="size-3.5" />
          </Button>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div
          className={
            darkBg
              ? "size-11 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-900 p-0.5"
              : "size-11 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-white p-0.5"
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolveOfflineAssetUrl(previewSrc)}
            alt={`${label}预览`}
            className="size-full rounded object-cover"
          />
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/x-icon"
            className="sr-only"
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              readImageFile(file, onChange, onFileError);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 shrink-0 text-xs"
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="size-3" />
            上传
          </Button>
          <Input
            aria-label={label}
            value={value}
            placeholder={required ? "/branding/hecai-logo-square.jpg" : "留空沿用默认"}
            className="h-8 min-w-0 flex-1 text-xs"
            onChange={(event) => onChange(event.target.value)}
            aria-invalid={!!error}
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function BrandingSettings() {
  const { brand, updateBrand, resetBrand } = useBrand();
  const [pending, setPending] = useState<BrandSettings | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof BrandSettings, string>>>({});
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  const draft = pending ?? brand;
  const isDirty = isDirtySnapshot(brand, draft);
  const setField = <K extends keyof BrandSettings>(key: K, value: BrandSettings[K]) => {
    setPending((previous) => ({ ...(previous ?? brand), [key]: value }));
  };

  const handleFileError = (message: string) => {
    setNoticeError(true);
    setNotice(message);
  };

  return (
    <PageContainer>
      <PageHeader
        title="品牌设置"
        description="配置企业租户名称、浅色/深色与折叠态标识、浏览器标签页信息及全局水印。"
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              resetBrand();
              setPending(null);
              setErrors({});
              setNoticeError(false);
              setNotice("已恢复默认品牌设置。");
            }}
          >
            <RotateCcw className="size-4" />
            恢复默认
          </Button>
        }
      />

      {notice && (
        <div
          role={noticeError ? "alert" : "status"}
          className={
            noticeError
              ? "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
              : "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
          }
        >
          {notice}
          <button type="button" className="text-xs underline" onClick={() => setNotice("")}>
            关闭提示
          </button>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-5">
        <form
          noValidate
          className="space-y-6 rounded-xl border bg-card p-6 text-card-foreground xl:col-span-3"
          onSubmit={(event) => {
            event.preventDefault();
            const result = brandSettingsSchema.safeParse(draft);
            if (!result.success) {
              const next: Partial<Record<keyof BrandSettings, string>> = {};
              for (const issue of result.error.issues) {
                const key = issue.path[0] as keyof BrandSettings;
                next[key] ??= issue.message;
              }
              setErrors(next);
              setNoticeError(true);
              setNotice("请修正表单中的错误后再保存。");
              return;
            }
            setErrors({});
            try {
              updateBrand(result.data);
              setPending(null);
              setNoticeError(false);
              setNotice("品牌设置已保存。");
            } catch {
              setNoticeError(true);
              setNotice("保存失败：浏览器本地存储空间不足或不可用。");
            }
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="brand-tenant-name">
                租户名称<span className="text-destructive">*</span>
              </Label>
              <Input
                id="brand-tenant-name"
                value={draft.tenantName}
                maxLength={40}
                placeholder="请输入企业或租户名称"
                onChange={(event) => setField("tenantName", event.target.value)}
                aria-invalid={!!errors.tenantName}
              />
              {errors.tenantName && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.tenantName}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand-tab-title">
                浏览器标签页名称<span className="text-destructive">*</span>
              </Label>
              <Input
                id="brand-tab-title"
                value={draft.tabTitle}
                maxLength={60}
                placeholder="例如：星河业务后台"
                onChange={(event) => setField("tabTitle", event.target.value)}
                aria-invalid={!!errors.tabTitle}
              />
              {errors.tabTitle && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.tabTitle}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3 border-t pt-5">
            <div>
              <p className="text-sm font-medium">品牌 Logo 变体</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                建议正方形图片，支持 PNG/JPG/WebP/SVG（≤ 512 KB）；留空则自动继承默认 Logo。
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {LOGO_VARIANTS.map((variant) => (
                <LogoUploadField
                  key={variant.key}
                  label={variant.label}
                  hint={variant.hint}
                  required={variant.required}
                  darkBg={variant.darkBg}
                  value={draft[variant.key]}
                  fallback={draft.logoUrl}
                  error={errors[variant.key]}
                  onChange={(next) => {
                    setField(variant.key, next);
                    setErrors((previous) => ({ ...previous, [variant.key]: undefined }));
                  }}
                  onFileError={handleFileError}
                />
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t pt-5">
            <Label htmlFor="brand-favicon-url">
              浏览器标签页图标<span className="text-destructive">*</span>
            </Label>
            <div className="flex flex-wrap items-center gap-3">
              <div className="size-10 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveOfflineAssetUrl(draft.faviconUrl)}
                  alt="标签页图标预览"
                  className="size-full object-cover"
                />
              </div>
              <input
                ref={faviconInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/x-icon"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  readImageFile(
                    file,
                    (dataUrl) => {
                      setField("faviconUrl", dataUrl);
                      setErrors((previous) => ({ ...previous, faviconUrl: undefined }));
                    },
                    handleFileError,
                  );
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => faviconInputRef.current?.click()}
              >
                <Upload className="size-3.5" />
                上传图标
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setField("faviconUrl", draft.logoUrl);
                  setErrors((previous) => ({ ...previous, faviconUrl: undefined }));
                }}
              >
                复用浅色 Logo
              </Button>
            </div>
            <Input
              id="brand-favicon-url"
              value={draft.faviconUrl}
              placeholder="/branding/hecai-logo-square.jpg 或 https://..."
              onChange={(event) => setField("faviconUrl", event.target.value)}
              aria-invalid={!!errors.faviconUrl}
            />
            {errors.faviconUrl && (
              <p role="alert" className="text-xs text-destructive">
                {errors.faviconUrl}
              </p>
            )}
          </div>

          <div className="space-y-3 border-t pt-5">
            <div className="flex items-center gap-2.5">
              <Checkbox
                id="brand-watermark-enabled"
                checked={draft.watermarkEnabled}
                onCheckedChange={(checked) => setField("watermarkEnabled", Boolean(checked))}
              />
              <Label htmlFor="brand-watermark-enabled" className="cursor-pointer">
                启用全局页面水印
              </Label>
            </div>
            <div className="space-y-1.5 pl-6">
              <Label htmlFor="brand-watermark-text" className="text-xs text-muted-foreground">
                自定义水印文字（选填，留空默认使用「租户名称 · 当前用户」）
              </Label>
              <Input
                id="brand-watermark-text"
                value={draft.watermarkText}
                maxLength={40}
                disabled={!draft.watermarkEnabled}
                placeholder="例如：内部资料 请勿外传"
                onChange={(event) => setField("watermarkText", event.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={!isDirty}
              onClick={() => {
                setPending(null);
                setErrors({});
              }}
            >
              放弃更改
            </Button>
            <Button type="submit">保存品牌设置</Button>
          </div>
        </form>

        <aside className="space-y-5 xl:col-span-2">
          <section className="space-y-5 rounded-xl border bg-card p-6 text-card-foreground">
            <h2 className="text-sm font-semibold">实时效果预览</h2>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">浅色侧栏（展开 / 收起）</p>
              <div className="flex items-center gap-3">
                <div className="flex h-14 flex-1 items-center gap-2.5 rounded-lg border bg-white px-3.5 text-slate-900">
                  <span className="size-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveBrandLogo(draft, { isDark: false, collapsed: false })}
                      alt=""
                      className="size-full object-cover"
                    />
                  </span>
                  <span className="truncate text-sm font-semibold">
                    {draft.tenantName || "未命名租户"}
                  </span>
                </div>
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border bg-white">
                  <span className="size-9 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveBrandLogo(draft, { isDark: false, collapsed: true })}
                      alt=""
                      className="size-full object-cover"
                    />
                  </span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">深色侧栏（展开 / 收起）</p>
              <div className="flex items-center gap-3">
                <div className="flex h-14 flex-1 items-center gap-2.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 text-slate-100">
                  <span className="size-9 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveBrandLogo(draft, { isDark: true, collapsed: false })}
                      alt=""
                      className="size-full object-cover"
                    />
                  </span>
                  <span className="truncate text-sm font-semibold">
                    {draft.tenantName || "未命名租户"}
                  </span>
                </div>
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900">
                  <span className="size-9 overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveBrandLogo(draft, { isDark: true, collapsed: true })}
                      alt=""
                      className="size-full object-cover"
                    />
                  </span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">浏览器标签页</p>
              <div className="rounded-t-lg border bg-muted/60 px-3 pt-2">
                <div className="inline-flex max-w-full items-center gap-2 rounded-t-md border border-b-0 bg-card px-3 py-1.5 text-xs">
                  <span className="size-4 shrink-0 overflow-hidden rounded-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveOfflineAssetUrl(draft.faviconUrl)}
                      alt=""
                      className="size-full object-cover"
                    />
                  </span>
                  <span className="truncate">{draft.tabTitle || "未命名标签页"}</span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">水印状态</p>
              <p className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
                {draft.watermarkEnabled
                  ? `已启用：${draft.watermarkText.trim() || `${draft.tenantName} · 当前用户`}`
                  : "未启用全局水印"}
              </p>
            </div>
          </section>
        </aside>
      </div>
    </PageContainer>
  );
}
