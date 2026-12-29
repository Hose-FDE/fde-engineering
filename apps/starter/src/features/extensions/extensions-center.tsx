"use client";

import { useState } from "react";
import { Blocks, Check, Palette, RotateCcw } from "lucide-react";
import { Badge } from "@fde/ui/components/badge";
import { Button } from "@fde/ui/components/button";
import { PageContainer } from "@fde/ui/components/page-container";
import { PageHeader } from "@fde/ui/components/page-header";
import { StatusPill } from "@fde/ui/components/status-pill";
import { cn } from "@fde/ui/lib/utils";
import { useExtensions } from "@/core/extensions/extension-runtime";
import type { SlotName } from "@/core/extensions/types";
import { COLOR_MODES, DENSITY_MODES, THEME_PRESETS } from "@/core/theme/theme-presets";
import { useAppTheme } from "@/core/theme/theme-provider";

export function ExtensionsCenter() {
  const { modules, slotCatalog, isEnabled, setModuleEnabled, resetExtensions, getSlotItems } =
    useExtensions();
  const { colorMode, setColorMode, preset, setPreset, density, setDensity } = useAppTheme();
  const [notice, setNotice] = useState("");

  const handleToggle = (moduleId: string, moduleName: string, nextEnabled: boolean) => {
    try {
      setModuleEnabled(moduleId, nextEnabled);
      setNotice(`扩展「${moduleName}」已${nextEnabled ? "启用" : "停用"}。`);
    } catch {
      setNotice("无法保存扩展开关状态：请检查浏览器本地存储设置。");
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="扩展与主题"
        description="管理可选业务扩展模块与界面主题外观。"
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              try {
                resetExtensions();
                setNotice("已恢复全部可选扩展的默认启用状态。");
              } catch {
                setNotice("恢复默认失败：请检查浏览器本地存储设置。");
              }
            }}
          >
            <RotateCcw className="size-4" />
            恢复默认扩展
          </Button>
        }
      />

      {notice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-accent px-4 py-3 text-sm text-accent-foreground"
        >
          {notice}
          <button type="button" className="text-xs underline" onClick={() => setNotice("")}>
            关闭提示
          </button>
        </div>
      )}

      <section className="space-y-4 rounded-xl border bg-card p-6 text-card-foreground">
        <div className="flex items-center gap-2">
          <Blocks className="size-5 text-primary" />
          <div>
            <h2 className="text-base font-semibold">模块与扩展列表</h2>
            <p className="text-xs text-muted-foreground">
              核心模块常驻运行；可选扩展支持按需启用或停用。
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {modules.map((mod) => {
            const active = isEnabled(mod.id);
            return (
              <article
                key={mod.id}
                className="flex flex-col justify-between gap-4 rounded-xl border bg-background/60 p-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold">{mod.name}</h3>
                        <Badge variant="outline" className="text-[10px]">
                          v{mod.version}
                        </Badge>
                        <Badge
                          variant={mod.kind === "core" ? "secondary" : "outline"}
                          className="text-[10px]"
                        >
                          {mod.kind === "core" ? "核心模块" : "可选扩展"}
                        </Badge>
                      </div>
                    </div>
                    <StatusPill tone={active ? "success" : "neutral"}>
                      {active ? "已启用" : "已停用"}
                    </StatusPill>
                  </div>
                  <p className="text-xs leading-5 text-muted-foreground">{mod.description}</p>
                  <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                    <span>页面：{mod.routes?.length ?? 0}</span>
                    <span>·</span>
                    <span>挂载项：{mod.slots?.length ?? 0}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t pt-3">
                  <span className="text-[11px] text-muted-foreground">
                    {mod.optional ? "可按项目需求启用或停用" : "核心运行模块，不可停用"}
                  </span>
                  {mod.optional && (
                    <Button
                      type="button"
                      size="sm"
                      variant={active ? "outline" : "default"}
                      aria-label={`${active ? "停用" : "启用"}${mod.name}`}
                      onClick={() => handleToggle(mod.id, mod.name, !active)}
                    >
                      {active ? "停用" : "启用"}
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-6 text-card-foreground">
        <div>
          <h2 className="text-base font-semibold">扩展挂载状态</h2>
          <p className="mt-1 text-xs text-muted-foreground">查看各业务位置当前生效的扩展功能。</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {slotCatalog.map((slot) => {
            const items = getSlotItems(slot.name as SlotName);
            return (
              <div key={slot.name} className="space-y-2 rounded-xl border bg-background/60 p-4">
                <h3 className="text-sm font-semibold">{slot.label}</h3>
                <p className="text-xs text-muted-foreground">{slot.description}</p>
                {items.length > 0 ? (
                  <ul className="space-y-1.5 pt-1">
                    {items.map((item) => (
                      <li
                        key={`${item.moduleId}:${item.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-1.5 text-xs"
                      >
                        <span className="font-medium">{item.label}</span>
                        <span className="text-[11px] text-muted-foreground">{item.moduleName}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="pt-1 text-xs text-muted-foreground">当前无生效挂载项</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-5 rounded-xl border bg-card p-6 text-card-foreground">
        <div className="flex items-center gap-2">
          <Palette className="size-5 text-primary" />
          <div>
            <h2 className="text-base font-semibold">外观主题与显示密度</h2>
            <p className="text-xs text-muted-foreground">
              外观模式、品牌色与全局密度相互独立，偏好自动保存到当前浏览器。
            </p>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">外观模式</p>
            <div className="flex flex-wrap gap-2">
              {COLOR_MODES.map((mode) => (
                <Button
                  key={mode.id}
                  type="button"
                  size="sm"
                  variant={colorMode === mode.id ? "default" : "outline"}
                  aria-pressed={colorMode === mode.id}
                  onClick={() => setColorMode(mode.id)}
                >
                  {mode.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">全局密度</p>
            <div className="flex flex-wrap gap-2">
              {DENSITY_MODES.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={density === item.id ? "default" : "outline"}
                  aria-pressed={density === item.id}
                  onClick={() => setDensity(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2 xl:col-span-3">
            <p className="text-xs font-medium text-muted-foreground">品牌主题预设</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {THEME_PRESETS.map((item) => {
                const selected = preset === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPreset(item.id)}
                    className={cn(
                      "rounded-lg border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                      selected
                        ? "border-primary bg-accent/60"
                        : "bg-background/60 hover:bg-muted/60",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-semibold">
                        <span
                          aria-hidden="true"
                          className="size-3 rounded-full"
                          style={{ backgroundColor: item.swatch }}
                        />
                        {item.label}
                      </span>
                      {selected && <Check className="size-3.5 text-primary" />}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </PageContainer>
  );
}
