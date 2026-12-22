import { readFile, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

// PR 标题与模板校验及创建工具；终端输出统一使用英文 ASCII。
const COMMIT_TITLE_PATTERN =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert|infra)(\([a-z0-9_.-]+\))?: (.{2,})$/;
const REQUIRED_SECTIONS = ["## 问题与结果", "## 验证", "## 文档同步检查", "## 风险与例外"];

function fail(message) {
  console.error(`[pr-tool] ERROR: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  if (command !== "check" && command !== "create") {
    fail(
      "usage: node scripts/pr-tool.mjs <check|create> --title <title> --body-file <path> [--base <branch>] [--draft]",
    );
  }
  const options = { command, title: "", bodyFile: "", base: "main", draft: false };
  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (arg === "--title") options.title = rest[++i] ?? "";
    else if (arg === "--body-file") options.bodyFile = rest[++i] ?? "";
    else if (arg === "--base") options.base = rest[++i] ?? "";
    else if (arg === "--draft") options.draft = true;
    else fail(`unknown argument: ${arg}`);
  }
  if (!options.title.trim()) fail("--title is required");
  if (!options.bodyFile.trim()) fail("--body-file is required");
  return options;
}

function validateTitle(title) {
  const match = COMMIT_TITLE_PATTERN.exec(title.trim());
  if (!match || !/[\u4e00-\u9fff]/.test(match[3])) {
    fail(
      `invalid PR title '${title}'. Expected Conventional Commits with Simplified Chinese description, e.g. 'infra: 引入协作规范'.`,
    );
  }
}

function extractSection(markdown, heading) {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`^${escaped}\\s*$`, "m").exec(markdown);
  if (!match) return null;
  const after = markdown.slice(match.index + match[0].length);
  const nextHeading = after.search(/\n##\s+/);
  return nextHeading === -1 ? after : after.slice(0, nextHeading);
}

function validateBody(body) {
  for (const section of REQUIRED_SECTIONS) {
    const escaped = section.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`^${escaped}\\s*$`, "m").test(body)) {
      fail(`missing required template section: ${section}`);
    }
  }
  const docSection = extractSection(body, "## 文档同步检查") ?? "";
  const syncedChecked = /^\s*-\s*\[[xX]\]\s*已同步[：:]\s*(.+)$/m.exec(docSection);
  const skippedChecked = /^\s*-\s*\[[xX]\]\s*无需更新[：:]\s*(.+)$/m.exec(docSection);
  const checkedCount = (syncedChecked ? 1 : 0) + (skippedChecked ? 1 : 0);
  if (checkedCount !== 1) {
    fail("in '文档同步检查', check exactly one of '已同步：' or '无需更新：' and provide details.");
  }
  const detail = (syncedChecked?.[1] ?? skippedChecked?.[1] ?? "").trim();
  const placeholders = new Set(["填写更新的文档路径", "说明原因", "..."]);
  if (!detail || placeholders.has(detail) || detail.length < 2) {
    fail("in '文档同步检查', replace the placeholder with actual doc paths or a reason.");
  }
}

const options = parseArgs(process.argv.slice(2));
validateTitle(options.title);

let rawBody;
try {
  rawBody = await readFile(options.bodyFile, "utf8");
} catch (error) {
  fail(`failed to read body file '${options.bodyFile}': ${error.message}`);
}

const normalizedBody = rawBody.replace(/\r\n/g, "\n");
validateBody(normalizedBody);

if (normalizedBody !== rawBody) {
  await writeFile(options.bodyFile, normalizedBody, "utf8");
}

console.log("[pr-tool] OK: title and PR body match template requirements.");

if (options.command === "check") process.exit(0);

const ghArgs = [
  "pr",
  "create",
  "--base",
  options.base,
  "--title",
  options.title,
  "--body-file",
  options.bodyFile,
];
if (options.draft) ghArgs.push("--draft");

const result = spawnSync("gh", ghArgs, { stdio: "inherit" });
if (result.error) fail(`failed to invoke gh CLI: ${result.error.message}`);
process.exit(result.status ?? 1);
