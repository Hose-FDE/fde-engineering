import test from "node:test";
import assert from "node:assert/strict";
import {
  createExtensionRegistry,
  getDefaultDisabledIds,
  isModuleEnabled,
  parseDisabledExtensionIds,
} from "./registry.ts";
import type { FeatureModuleDefinition } from "./types.ts";

const makeModules = (): FeatureModuleDefinition[] => [
  {
    id: "core-a",
    name: "核心模块 A",
    version: "1.0.0",
    description: "core",
    kind: "core",
    routes: [
      { id: "r-standards", path: "/standards", title: "工程约定", groupId: "settings", order: 20 },
      { id: "r-reviews", path: "/reviews", title: "审核记录", groupId: "business", order: 10 },
    ],
    slots: [
      {
        id: "s-core",
        slot: "header.actions",
        label: "核心动作",
        order: 20,
        render: () => null,
      },
    ],
  },
  {
    id: "ext-opt",
    name: "可选扩展",
    version: "1.0.0",
    description: "optional",
    kind: "extension",
    optional: true,
    defaultEnabled: true,
    routes: [
      {
        id: "r-branding",
        path: "/settings/branding",
        title: "品牌设置",
        groupId: "settings",
        order: 10,
      },
    ],
    slots: [
      {
        id: "s-opt",
        slot: "header.actions",
        label: "扩展动作",
        order: 10,
        render: () => null,
      },
    ],
  },
  {
    id: "ext-off",
    name: "默认关闭扩展",
    version: "1.0.0",
    description: "disabled by default",
    kind: "extension",
    optional: true,
    defaultEnabled: false,
  },
];

test("createExtensionRegistry 拦截重复模块 ID 和重复路由", () => {
  assert.throws(
    () =>
      createExtensionRegistry([
        { id: "dup", name: "1", version: "1", description: "", kind: "core" },
        { id: "dup", name: "2", version: "1", description: "", kind: "core" },
      ]),
    /Duplicate module id/,
  );

  assert.throws(
    () =>
      createExtensionRegistry([
        {
          id: "m1",
          name: "1",
          version: "1",
          description: "",
          kind: "core",
          routes: [{ id: "r1", path: "/same", title: "A", groupId: "business", order: 1 }],
        },
        {
          id: "m2",
          name: "2",
          version: "1",
          description: "",
          kind: "core",
          routes: [{ id: "r2", path: "/same", title: "B", groupId: "settings", order: 2 }],
        },
      ]),
    /Duplicate route path/,
  );
});

test("一级/二级导航树与插槽按模块启停和 order 过滤排序", () => {
  const registry = createExtensionRegistry(makeModules());
  const enabled = new Set(["core-a", "ext-opt"]);
  const tree = registry.getNavigationTree({ enabledModuleIds: enabled });
  assert.deepEqual(
    tree.map((g) => [g.id, g.title, g.items.map((i) => i.path)]),
    [
      ["business", "业务管理", ["/reviews"]],
      ["settings", "系统设置", ["/settings/branding", "/standards"]],
    ],
  );

  const headerItems = registry.getSlotItems("header.actions", { enabledModuleIds: enabled });
  assert.deepEqual(
    headerItems.map((i) => i.id),
    ["s-opt", "s-core"],
  );

  const headerAfterDisable = registry.getSlotItems("header.actions", {
    enabledModuleIds: new Set(["core-a"]),
  });
  assert.deepEqual(
    headerAfterDisable.map((i) => i.id),
    ["s-core"],
  );
});

test("resolveRoute 返回二级路由标题与所属一级菜单名称", () => {
  const registry = createExtensionRegistry(makeModules());
  assert.equal(registry.resolveRoute("/reviews")?.title, "审核记录");
  assert.equal(registry.resolveRoute("/reviews")?.groupTitle, "业务管理");
  assert.equal(registry.resolveRoute("/settings/branding")?.groupTitle, "系统设置");
  assert.equal(registry.resolveRoute("/reviews/detail")?.title, "审核记录");
  assert.equal(registry.resolveRoute("/missing"), undefined);

  assert.deepEqual(getDefaultDisabledIds(makeModules()), ["ext-off"]);
  assert.equal(isModuleEnabled({ id: "core-a" }, new Set(["core-a"])), true);
  assert.equal(isModuleEnabled({ id: "ext-opt", optional: true }, new Set(["ext-opt"])), false);
  assert.deepEqual(parseDisabledExtensionIds('["a", 123, "", "b"]'), ["a", "b"]);
  assert.deepEqual(parseDisabledExtensionIds("invalid"), []);
});
