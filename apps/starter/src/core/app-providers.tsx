"use client";

import type { ReactNode } from "react";
import { BrandProvider } from "./brand/brand-provider";
import { BUILTIN_MODULES } from "./extensions/builtin-modules";
import { ExtensionProvider } from "./extensions/extension-runtime";
import { ThemeProvider } from "./theme/theme-provider";
import { UserProvider } from "./user/user-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <BrandProvider>
        <UserProvider>
          <ExtensionProvider modules={BUILTIN_MODULES}>{children}</ExtensionProvider>
        </UserProvider>
      </BrandProvider>
    </ThemeProvider>
  );
}
