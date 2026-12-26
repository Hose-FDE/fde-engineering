"use client";

import type { ReactNode } from "react";
import { ToastProvider } from "@fde/ui/components/toast";
import { TooltipProvider } from "@fde/ui/components/tooltip";
import { BrandProvider } from "./brand/brand-provider";
import { BUILTIN_MODULES } from "./extensions/builtin-modules";
import { ExtensionProvider } from "./extensions/extension-runtime";
import { SetupProvider } from "./setup/setup-provider";
import { ThemeProvider } from "./theme/theme-provider";
import { UserProvider } from "./user/user-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <BrandProvider>
        <UserProvider>
          <SetupProvider>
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
