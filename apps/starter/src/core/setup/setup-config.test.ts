import assert from "node:assert/strict";
import test from "node:test";
import {
  createDefaultSetupState,
  parseSetupState,
  pickSeed,
  resolveSeedMode,
  setupInputSchema,
} from "./setup-config.ts";

test("resolveSeedMode defaults to demo unless explicitly clean", () => {
  assert.equal(resolveSeedMode(undefined), "demo");
  assert.equal(resolveSeedMode("demo"), "demo");
  assert.equal(resolveSeedMode("clean"), "clean");
  assert.equal(resolveSeedMode(" CLEAN "), "clean");
});

test("pickSeed returns clean value in clean mode and demo value in demo mode", () => {
  assert.deepEqual(pickSeed("clean", [1, 2, 3], []), []);
  assert.deepEqual(pickSeed("demo", [1, 2, 3], []), [1, 2, 3]);
});

test("createDefaultSetupState locks demo initialized and leaves clean uninitialized", () => {
  assert.equal(createDefaultSetupState("demo").initialized, true);
  assert.equal(createDefaultSetupState("clean").initialized, false);
  assert.equal(parseSetupState("bad-json", "clean").initialized, false);
});

test("setupInputSchema validates required admin and branding fields", () => {
  const invalid = setupInputSchema.safeParse({
    tenantName: "a",
    tabTitle: "工作台",
    rootDeptName: "总部",
    adminName: "张三",
    adminEmail: "bad-email",
    adminPassword: "123",
    dataProfile: "clean",
  });
  assert.equal(invalid.success, false);

  const valid = setupInputSchema.safeParse({
    tenantName: "星河企业云",
    tabTitle: "星河管理台",
    rootDeptName: "星河总部",
    adminName: "张明",
    adminEmail: "admin@xinghe.example.com",
    adminPassword: "StrongPassword!2026",
    dataProfile: "clean",
  });
  assert.equal(valid.success, true);
});
