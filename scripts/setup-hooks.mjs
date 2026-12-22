import { access } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const run = promisify(execFile);
const root = process.cwd();

try {
  await access(path.join(root, ".git"));
} catch {
  // 源码压缩包或无 .git 目录时静默跳过。
  process.exit(0);
}

try {
  await run("git", ["config", "core.hooksPath", ".githooks"], { cwd: root });
} catch {
  // 受限环境（如只读 .git/config）不阻断 pnpm install。
  console.warn("[prepare] WARN: could not set core.hooksPath to .githooks automatically.");
  console.warn("[prepare] Run manually: git config core.hooksPath .githooks");
}
