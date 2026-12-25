export const COLOR_MODES = [
  { id: "light", label: "浅色" },
  { id: "dark", label: "深色" },
  { id: "system", label: "跟随系统" },
] as const;

export type ColorMode = (typeof COLOR_MODES)[number]["id"];

export const THEME_PRESETS = [
  {
    id: "hecai-blue",
    label: "合思蓝",
    description: "默认企业蓝，适合通用交付与审核工作台",
    swatch: "#315ee7",
  },
  {
    id: "slate-neutral",
    label: "岩石灰",
    description: "克制中性色，适合财务与高密度数据报表",
    swatch: "#334155",
  },
  {
    id: "emerald-ops",
    label: "交付绿",
    description: "沉稳青绿色，适合运营看板与多客户白标",
    swatch: "#0f766e",
  },
] as const;

export type ThemePreset = (typeof THEME_PRESETS)[number]["id"];

export const DENSITY_MODES = [
  { id: "comfortable", label: "舒适密度" },
  { id: "compact", label: "紧凑密度" },
] as const;

export type DensityMode = (typeof DENSITY_MODES)[number]["id"];

export const COLOR_MODE_STORAGE_KEY = "fde.ui.color-mode.v1";
export const THEME_PRESET_STORAGE_KEY = "fde.ui.theme-preset.v1";
export const DENSITY_STORAGE_KEY = "fde.ui.density.v1";

function safeParseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function parseColorMode(raw: string): ColorMode {
  const value = safeParseJson(raw);
  return value === "dark" || value === "system" ? value : "light";
}

export function parseThemePreset(raw: string): ThemePreset {
  const value = safeParseJson(raw);
  return value === "slate-neutral" || value === "emerald-ops" ? value : "hecai-blue";
}

export function parseDensity(raw: string): DensityMode {
  const value = safeParseJson(raw);
  return value === "compact" ? "compact" : "comfortable";
}

export function resolveEffectiveDark(mode: ColorMode, prefersDark: boolean): boolean {
  if (mode === "system") return prefersDark;
  return mode === "dark";
}
