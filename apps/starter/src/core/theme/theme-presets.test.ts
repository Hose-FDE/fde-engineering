import test from "node:test";
import assert from "node:assert/strict";
import {
  parseColorMode,
  parseDensity,
  parseThemePreset,
  resolveEffectiveDark,
} from "./theme-presets.ts";

test("主题解析函数识别合法值并在损坏时安全回退默认值", () => {
  assert.equal(parseColorMode(JSON.stringify("dark")), "dark");
  assert.equal(parseColorMode(JSON.stringify("system")), "system");
  assert.equal(parseColorMode("not-json"), "light");
  assert.equal(parseColorMode(JSON.stringify("unknown")), "light");

  assert.equal(parseThemePreset(JSON.stringify("slate-neutral")), "slate-neutral");
  assert.equal(parseThemePreset(JSON.stringify("emerald-ops")), "emerald-ops");
  assert.equal(parseThemePreset(JSON.stringify("red")), "hecai-blue");
  assert.equal(parseThemePreset("{"), "hecai-blue");

  assert.equal(parseDensity(JSON.stringify("compact")), "compact");
  assert.equal(parseDensity(JSON.stringify("comfortable")), "comfortable");
  assert.equal(parseDensity(JSON.stringify("loose")), "comfortable");
  assert.equal(parseDensity(""), "comfortable");
});

test("resolveEffectiveDark 正确处理跟随系统与显式模式", () => {
  assert.equal(resolveEffectiveDark("light", true), false);
  assert.equal(resolveEffectiveDark("dark", false), true);
  assert.equal(resolveEffectiveDark("system", true), true);
  assert.equal(resolveEffectiveDark("system", false), false);
});
