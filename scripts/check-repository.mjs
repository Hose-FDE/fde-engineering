import { readdir, readFile, lstat, access } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const root = process.cwd();
const run = promisify(execFile);
const ignored = new Set([
  "node_modules",
  ".git",
  ".next",
  ".cache",
  "dist",
  "coverage",
  "test-results",
  "playwright-report",
  ".drafts",
]);
const violations = [];
const candidates = new Set();
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name) || entry.name === ".DS_Store") continue;
    // 未初始化 Git 时忽略本地 env；初始化后由 Git 文件清单检查强制暂存的 env。
    if (/^\.env(?:\.|$)/.test(entry.name) && !entry.name.endsWith(".example")) continue;
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(filename);
    else if (entry.isSymbolicLink())
      violations.push(`${path.relative(root, filename)}: 源码目录不接受符号链接`);
    else candidates.add(path.relative(root, filename));
  }
}
let gitAvailable = false;
try {
  const top = await run("git", ["rev-parse", "--show-toplevel"], { cwd: root });
  if (path.resolve(top.stdout.trim()) === path.resolve(root)) {
    const files = await run(
      "git",
      ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
      { cwd: root, maxBuffer: 10 * 1024 * 1024 },
    );
    for (const filename of files.stdout.split("\0").filter(Boolean)) candidates.add(filename);
    gitAvailable = true;
  }
} catch {
  /* 下载源码压缩包后也可检查，Git 初始化前忽略常见本地文件。 */
}
if (!gitAvailable) await walk(root);
for (const relative of candidates) {
  const basename = path.basename(relative);
  if (
    (/^\.env(?:\.|$)/.test(basename) && !basename.endsWith(".example")) ||
    /\.(pem|key|p12|pfx)$/i.test(basename)
  )
    violations.push(`${relative}: 凭据与本地环境文件不能提交`);
  if (["package-lock.json", "yarn.lock", "bun.lock", "bun.lockb"].includes(basename))
    violations.push(`${relative}: 默认项目统一使用 pnpm-lock.yaml`);
  try {
    const info = await lstat(path.join(root, relative));
    if (info.isSymbolicLink()) violations.push(`${relative}: 源码目录不接受符号链接`);
    if (info.size > 2 * 1024 * 1024)
      violations.push(`${relative}: 超过 2 MiB，请使用外部资产或说明规范例外`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
for (const required of [
  "pnpm-lock.yaml",
  "AGENTS.md",
  ".github/workflows/ci.yml",
  ".github/pull_request_template.md",
]) {
  try {
    await access(path.join(root, required));
  } catch {
    violations.push(`缺少 ${required}`);
  }
}
try {
  const rawSources = await readFile(path.join(root, "packages/ui/registry-sources.json"), "utf8");
  const sources = JSON.parse(rawSources);
  if (!Array.isArray(sources)) {
    violations.push("packages/ui/registry-sources.json 应为数组");
  } else {
    for (const entry of sources) {
      if (!entry || typeof entry.component !== "string") {
        violations.push("packages/ui/registry-sources.json 存在缺少 component 字段的条目");
        continue;
      }
      const componentPath = `packages/ui/src/components/${entry.component}.tsx`;
      try {
        await access(path.join(root, componentPath));
      } catch {
        violations.push(`registry-sources.json 引用了不存在的组件：${componentPath}`);
      }
    }
  }
} catch (error) {
  violations.push(`读取 packages/ui/registry-sources.json 失败：${error.message}`);
}
if (violations.length) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    `仓库基础检查通过（${gitAvailable ? "Git 文件清单" : "源码目录，未初始化 Git"}）；不替代专业密钥扫描。`,
  );
