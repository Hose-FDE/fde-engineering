"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import {
  COLOR_MODE_STORAGE_KEY,
  DENSITY_STORAGE_KEY,
  THEME_PRESET_STORAGE_KEY,
  parseColorMode,
  parseDensity,
  parseThemePreset,
  resolveEffectiveDark,
} from "./theme-presets";
import type { ColorMode, DensityMode, ThemePreset } from "./theme-presets";

type ThemeContextValue = {
  colorMode: ColorMode;
  setColorMode: (mode: ColorMode) => void;
  preset: ThemePreset;
  setPreset: (preset: ThemePreset) => void;
  density: DensityMode;
  setDensity: (density: DensityMode) => void;
  isDark: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [colorMode, setColorMode] = useStoredValue<ColorMode>(
    COLOR_MODE_STORAGE_KEY,
    "light",
    parseColorMode,
  );
  const [preset, setPreset] = useStoredValue<ThemePreset>(
    THEME_PRESET_STORAGE_KEY,
    "hecai-blue",
    parseThemePreset,
  );
  const [density, setDensity] = useStoredValue<DensityMode>(
    DENSITY_STORAGE_KEY,
    "comfortable",
    parseDensity,
  );
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemDark(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const isDark = resolveEffectiveDark(colorMode, systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.dataset.themePreset = preset;
    root.dataset.density = density;
  }, [isDark, preset, density]);

  return (
    <ThemeContext.Provider
      value={{ colorMode, setColorMode, preset, setPreset, density, setDensity, isDark }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useAppTheme 必须在 ThemeProvider 内部使用。");
  }
  return context;
}
