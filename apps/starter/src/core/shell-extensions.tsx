"use client";

import { Monitor, Moon, Palette, Sun } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@fde/ui/components/dropdown-menu";
import { defineFeatureModule, defineSlotContribution } from "./extensions/types";
import { NotificationBellAction } from "./notifications/notification-bell";
import { COLOR_MODES, DENSITY_MODES, THEME_PRESETS } from "./theme/theme-presets";
import type { ColorMode, DensityMode, ThemePreset } from "./theme/theme-presets";
import { useAppTheme } from "./theme/theme-provider";

function ThemeMenuAction() {
  const { colorMode, setColorMode, preset, setPreset, density, setDensity, isDark } = useAppTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="外观与主题"
          className="size-8"
        >
          {colorMode === "system" ? (
            <Monitor className="size-4" />
          ) : isDark ? (
            <Moon className="size-4" />
          ) : (
            <Sun className="size-4" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex items-center gap-1.5">
          <Palette className="size-3.5" />
          外观模式
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={colorMode}
          onValueChange={(value) => {
            if (COLOR_MODES.some((item) => item.id === value)) {
              setColorMode(value as ColorMode);
            }
          }}
        >
          {COLOR_MODES.map((item) => (
            <DropdownMenuRadioItem key={item.id} value={item.id}>
              {item.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>品牌预设</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={preset}
          onValueChange={(value) => {
            if (THEME_PRESETS.some((item) => item.id === value)) {
              setPreset(value as ThemePreset);
            }
          }}
        >
          {THEME_PRESETS.map((item) => (
            <DropdownMenuRadioItem key={item.id} value={item.id} className="gap-2">
              <span
                aria-hidden="true"
                className="inline-block size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.swatch }}
              />
              {item.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>全局密度</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={density}
          onValueChange={(value) => {
            if (DENSITY_MODES.some((item) => item.id === value)) {
              setDensity(value as DensityMode);
            }
          }}
        >
          {DENSITY_MODES.map((item) => (
            <DropdownMenuRadioItem key={item.id} value={item.id}>
              {item.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const shellCoreModule = defineFeatureModule({
  id: "core-shell",
  name: "应用外壳扩展",
  version: "0.3.0",
  description: "向顶栏提供消息通知铃铛、外观主题与显示密度快捷控制",
  kind: "core",
  slots: [
    defineSlotContribution({
      id: "notification-bell",
      slot: "header.actions",
      label: "消息通知",
      order: 5,
      render: () => <NotificationBellAction />,
    }),
    defineSlotContribution({
      id: "theme-menu",
      slot: "header.actions",
      label: "外观与主题",
      order: 10,
      render: () => <ThemeMenuAction />,
    }),
  ],
});
