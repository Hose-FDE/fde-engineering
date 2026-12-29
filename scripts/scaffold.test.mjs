import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import {
  parseScaffoldArgs,
  rewriteProjectIdentifiers,
  scaffoldProject,
  stripExampleBlocks,
} from "./scaffold.mjs";

test("parseScaffoldArgs validates name, title, and flags", () => {
  const parsed = parseScaffoldArgs([
    "../my-app",
    "--name",
    "my-app",
    "--title",
    "我的业务系统",
    "--git",
    "--dry-run",
  ]);
  assert.deepEqual(parsed, {
    targetDir: "../my-app",
    name: "my-app",
    title: "我的业务系统",
    git: true,
    dryRun: true,
  });

  assert.throws(() => parseScaffoldArgs(["../app", "--name", "MyApp", "--title", "测试"]));
  assert.throws(() => parseScaffoldArgs(["../app", "--name", "fde", "--title", "测试"]));
  assert.throws(() => parseScaffoldArgs(["../app", "--name", "my-app", "--title", "A"]));
  assert.throws(() => parseScaffoldArgs(["--name", "my-app", "--title", "测试"]));
});

test("stripExampleBlocks removes marked sections and rejects unmatched markers", () => {
  const sample = [
    "const a = 1;",
    "// @example:start",
    "import { x } from '@/examples';",
    "// @example:end",
    "const b = 2;",
    "<!-- @example:start -->",
    "demo line",
    "<!-- @example:end -->",
    "end",
  ].join("\n");
  assert.equal(stripExampleBlocks(sample, "test.ts"), "const a = 1;\nconst b = 2;\nend");

  assert.throws(
    () => stripExampleBlocks("// @example:start\norphan", "broken.ts"),
    /Unclosed @example:start/,
  );
  assert.throws(
    () => stripExampleBlocks("x\n// @example:end", "broken.ts"),
    /Unmatched @example:end/,
  );
});

test("rewriteProjectIdentifiers separates technical name and display title", () => {
  const pkg = rewriteProjectIdentifiers(
    JSON.stringify({
      name: "fde-engineering",
      description: "old",
      scripts: { dev: "pnpm dev", scaffold: "node x", "build:demo-html": "node y" },
    }),
    "package.json",
    { name: "acme-portal", title: "星河门户" },
  );
  const parsedPkg = JSON.parse(pkg);
  assert.equal(parsedPkg.name, "acme-portal");
  assert.equal(parsedPkg.description, "星河门户");
  assert.equal("scaffold" in parsedPkg.scripts, false);
  assert.equal("build:demo-html" in parsedPkg.scripts, false);

  const brand = rewriteProjectIdentifiers(
    'tenantName: "合思FDE",\ntabTitle: "合思企业工作台",\nKEY = "fde.settings.brand.v1";',
    "apps/starter/src/core/brand/brand-settings.ts",
    { name: "acme-portal", title: "星河门户" },
  );
  assert.match(brand, /tenantName: "星河门户"/);
  assert.match(brand, /tabTitle: "星河门户"/);
  assert.match(brand, /KEY = "acme-portal\.settings\.brand\.v1"/);
});

test("scaffoldProject respects dryRun, rejects non-empty targets, and strips examples", async () => {
  const tempRoot = mkdtempSync(path.join(tmpdir(), "fde-scaffold-unit-"));
  try {
    const dryTarget = path.join(tempRoot, "dry-app");
    const dryResult = await scaffoldProject({
      targetDir: dryTarget,
      name: "dry-app",
      title: "演练系统",
      dryRun: true,
    });
    assert.equal(dryResult.dryRun, true);
    assert.equal(existsSync(dryTarget), false);

    const occupied = path.join(tempRoot, "occupied");
    mkdirSync(occupied);
    writeFileSync(path.join(occupied, "keep.txt"), "do not overwrite\n");
    await assert.rejects(
      () => scaffoldProject({ targetDir: occupied, name: "occ-app", title: "占用测试" }),
      /not empty/,
    );

    const realTarget = path.join(tempRoot, "real-app");
    await scaffoldProject({
      targetDir: realTarget,
      name: "real-app",
      title: "星河业务台",
    });
    assert.equal(existsSync(path.join(realTarget, "apps/starter/src/examples")), false);
    assert.equal(existsSync(path.join(realTarget, "apps/starter/src/app/reviews")), false);
    assert.equal(existsSync(path.join(realTarget, "docs/project-profile.md")), true);

    const pkg = JSON.parse(readFileSync(path.join(realTarget, "package.json"), "utf8"));
    assert.equal(pkg.name, "real-app");
    assert.equal(pkg.description, "星河业务台");

    const readme = readFileSync(path.join(realTarget, "README.md"), "utf8");
    assert.match(readme, /^# 星河业务台/);
    assert.equal(readme.includes("@fde/"), false);
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
});
