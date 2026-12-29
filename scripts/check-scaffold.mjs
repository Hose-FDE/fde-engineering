import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { scaffoldProject } from "./scaffold.mjs";

const SAMPLE_NAME = "sample-workbench";
const SAMPLE_TITLE = "示例业务工作台";

const FORBIDDEN_PATHS = [
  "apps/starter/src/examples",
  "apps/starter/src/app/reviews",
  "apps/starter/src/app/todos",
  "apps/starter/src/app/components",
  "apps/starter/src/app/standards",
  "apps/starter/src/offline",
  "scripts/scaffold.mjs",
  "scripts/scaffold.test.mjs",
  "scripts/check-scaffold.mjs",
  "scripts/build-offline-demo.mjs",
  ".github/workflows/pages.yml",
];

const FORBIDDEN_TOKENS = [
  "@example:start",
  "@example:end",
  "@fde/",
  "fde-engineering",
  "fde-starter",
  '"fde.',
  "__Host-fde_session",
];

const IGNORED_DIRS = new Set([".git", "node_modules", ".next"]);
const BINARY_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".ico", ".woff", ".woff2"]);

function walkTextFiles(rootDir, currentDir = rootDir, acc = []) {
  for (const entry of readdirSync(currentDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      walkTextFiles(rootDir, path.join(currentDir, entry.name), acc);
    } else if (entry.isFile()) {
      const absPath = path.join(currentDir, entry.name);
      const relPosix = path.relative(rootDir, absPath).replaceAll("\\", "/");
      if (relPosix.includes("THIRD_PARTY_LICENSES")) continue;
      if (BINARY_EXTS.has(path.extname(entry.name).toLowerCase())) continue;
      acc.push({ absPath, relPosix });
    }
  }
  return acc;
}

function assertCleanScaffold(targetDir) {
  const failures = [];

  for (const relPath of FORBIDDEN_PATHS) {
    if (existsSync(path.join(targetDir, relPath))) {
      failures.push(`forbidden path remained: ${relPath}`);
    }
  }

  for (const { absPath, relPosix } of walkTextFiles(targetDir)) {
    const content = readFileSync(absPath, "utf8");
    for (const token of FORBIDDEN_TOKENS) {
      if (content.includes(token)) {
        failures.push(`${relPosix}: leftover token "${token}"`);
      }
    }
  }

  for (const expectedFile of [
    "README.md",
    "apps/starter/src/app/layout.tsx",
    "apps/starter/src/core/brand/brand-settings.ts",
  ]) {
    const absPath = path.join(targetDir, expectedFile);
    if (!existsSync(absPath) || !readFileSync(absPath, "utf8").includes(SAMPLE_TITLE)) {
      failures.push(`${expectedFile}: missing display title "${SAMPLE_TITLE}"`);
    }
  }

  if (failures.length > 0) {
    throw new Error(
      `Scaffold integrity check failed:\n${failures.map((f) => `  - ${f}`).join("\n")}`,
    );
  }
}

async function main() {
  process.stdout.write("[check-scaffold] Running scaffold unit tests...\n");
  execFileSync(process.execPath, ["--test", "scripts/scaffold.test.mjs"], { stdio: "inherit" });

  const tempRoot = mkdtempSync(path.join(tmpdir(), "fde-scaffold-verify-"));
  const targetDir = path.join(tempRoot, SAMPLE_NAME);
  try {
    process.stdout.write(`[check-scaffold] Scaffolding sample project at ${targetDir}...\n`);
    await scaffoldProject({
      targetDir,
      name: SAMPLE_NAME,
      title: SAMPLE_TITLE,
      git: true,
    });

    assertCleanScaffold(targetDir);
    process.stdout.write("[check-scaffold] Static cleanliness assertions passed.\n");

    process.stdout.write("[check-scaffold] Installing dependencies in scaffolded project...\n");
    execFileSync("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], {
      cwd: targetDir,
      stdio: "inherit",
    });

    process.stdout.write("[check-scaffold] Running pnpm verify in scaffolded project...\n");
    execFileSync("pnpm", ["verify"], {
      cwd: targetDir,
      stdio: "inherit",
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
    });

    process.stdout.write("[check-scaffold] OK: scaffolded project is clean and passes verify.\n");
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`[check-scaffold] ERROR: ${message}\n`);
  process.exitCode = 1;
});
