import { readdir, readFile, lstat, access } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

// 仓库基础与跨平台合规检查；终端输出统一使用英文 ASCII，避免 Windows 代码页乱码。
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
const windowsIllegalChars = /[:*?"<>|]/;
const windowsReservedName = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const markdownLinkPattern = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

const violations = [];
const candidates = new Set();

async function exists(targetPath) {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name) || entry.name === ".DS_Store") continue;
    // 未初始化 Git 时忽略本地 env；初始化后由 Git 文件清单检查强制暂存的 env。
    if (/^\.env(?:\.|$)/.test(entry.name) && !entry.name.endsWith(".example")) continue;
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(filename);
    else if (entry.isSymbolicLink())
      violations.push(`${path.relative(root, filename)}: symlinks are not allowed`);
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

// 1. 根目录非隐藏目录名必须全小写（仅小写字母、数字、连字符）
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name.startsWith(".") || entry.name === "node_modules") continue;
  if (!/^[a-z0-9-]+$/.test(entry.name)) {
    violations.push(`${entry.name}/: root directory names must be lowercase [a-z0-9-]+`);
  }
}

// 2. 文件安全、大小与 Windows 文件名合规性检查
const markdownFiles = [];
for (const relative of candidates) {
  const basename = path.basename(relative);
  if (
    (/^\.env(?:\.|$)/.test(basename) && !basename.endsWith(".example")) ||
    /\.(pem|key|p12|pfx)$/i.test(basename)
  )
    violations.push(`${relative}: credentials and local env files must not be committed`);
  if (["package-lock.json", "yarn.lock", "bun.lock", "bun.lockb"].includes(basename))
    violations.push(`${relative}: use pnpm-lock.yaml only`);
  if (windowsIllegalChars.test(basename))
    violations.push(`${relative}: filename contains Windows illegal characters (: * ? " < > |)`);
  const baseNoExt = basename.replace(/\.[^.]*$/, "");
  if (windowsReservedName.test(baseNoExt))
    violations.push(`${relative}: filename uses a reserved Windows device name`);
  if (relative.endsWith(".md") && !relative.startsWith("packages/ui/THIRD_PARTY_LICENSES")) {
    markdownFiles.push(relative);
  }
  try {
    const info = await lstat(path.join(root, relative));
    if (info.isSymbolicLink()) violations.push(`${relative}: symlinks are not allowed`);
    if (info.size > 2 * 1024 * 1024)
      violations.push(`${relative}: exceeds 2 MiB; move to external storage or document exception`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

// 3. 必备协作与工程文件检查
for (const required of [
  "pnpm-lock.yaml",
  "AGENTS.md",
  ".mailmap",
  ".githooks/pre-commit",
  ".githooks/commit-msg",
  ".githooks/pre-push",
  ".agents/rules/collaboration.md",
  ".agents/rules/documentation-sync.md",
  ".agents/rules/ui-production-copy.md",
  ".agents/rules/ui-layout-density.md",
  ".agents/skills/repo-gh/SKILL.md",
  ".github/workflows/ci.yml",
  ".github/workflows/ci-docs.yml",
  ".github/pull_request_template.md",
]) {
  if (!(await exists(path.join(root, required)))) {
    violations.push(`missing required file: ${required}`);
  }
}

// 4. shadcn 来源清单与组件文件一致性检查
try {
  const rawSources = await readFile(path.join(root, "packages/ui/registry-sources.json"), "utf8");
  const sources = JSON.parse(rawSources);
  if (!Array.isArray(sources)) {
    violations.push("packages/ui/registry-sources.json must be an array");
  } else {
    for (const entry of sources) {
      if (!entry || typeof entry.component !== "string") {
        violations.push("packages/ui/registry-sources.json contains an entry without component");
        continue;
      }
      const componentPath = `packages/ui/src/components/${entry.component}.tsx`;
      if (!(await exists(path.join(root, componentPath)))) {
        violations.push(`registry-sources.json references missing component: ${componentPath}`);
      }
    }
  }
} catch (error) {
  violations.push(`failed to read packages/ui/registry-sources.json: ${error.message}`);
}

// 5. Markdown 仓内相对链接检查（跳过外链、锚点与代码块）
for (const mdFile of markdownFiles) {
  const raw = await readFile(path.join(root, mdFile), "utf8").catch((error) => {
    if (error.code === "ENOENT") return "";
    throw error;
  });
  const withoutCodeBlocks = raw.replace(/```[\s\S]*?```/g, "");
  for (const match of withoutCodeBlocks.matchAll(markdownLinkPattern)) {
    const target = match[1];
    if (
      !target ||
      target.startsWith("#") ||
      /^(https?:|mailto:|file:|data:)/i.test(target) ||
      target.includes("<")
    ) {
      continue;
    }
    const cleanTarget = target.split("#")[0].split("?")[0];
    if (!cleanTarget) continue;
    const resolved = path.resolve(path.dirname(path.join(root, mdFile)), cleanTarget);
    if (!(await exists(resolved))) {
      violations.push(`${mdFile}: broken relative link -> ${target}`);
    }
  }
}

if (violations.length) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  const mode = gitAvailable ? "git file list" : "source directory without git";
  console.log(`[check-repo] OK (${mode}); does not replace dedicated secret scanning.`);
}
