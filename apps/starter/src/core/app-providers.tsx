"use client";

import type { ReactNode } from "react";
import { ToastProvider } from "@fde/ui/components/toast";
import { TooltipProvider } from "@fde/ui/components/tooltip";
import { BrandProvider } from "./brand/brand-provider";
import { BUILTIN_MODULES } from "./extensions/builtin-modules";
import { ExtensionProvider } from "./extensions/extension-runtime";
import type { SeedMode } from "./setup/setup-config";
import { SetupProvider } from "./setup/setup-provider";
import { ThemeProvider } from "./theme/theme-provider";
import { UserProvider } from "./user/user-provider";
// @example:start
import { applyExampleSeed } from "@/examples";
// @example:end

const SEED_HANDLERS: ReadonlyArray<(mode: SeedMode) => void> = [
  // @example:start
  applyExampleSeed,
  // @example:end
  // 可在此处挂载项目自定义初始化种子处理器
];

function applyAppSeed(mode: SeedMode): void {
  for (const handler of SEED_HANDLERS) {
    handler(mode);
  }
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <BrandProvider>
        <UserProvider>
          <SetupProvider onApplySeed={applyAppSeed}>
            <TooltipProvider>
              <ToastProvider>
                <ExtensionProvider modules={BUILTIN_MODULES}>{children}</ExtensionProvider>
              </ToastProvider>
            </TooltipProvider>
          </SetupProvider>
        </UserProvider>
      </BrandProvider>
    </ThemeProvider>
  );
}
