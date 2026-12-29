import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
  copyFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_ROOT = path.resolve(SCRIPT_DIR, "..");

const NAME_PATTERN = /^[a-z][a-z0-9-]{1,39}$/;
const RESERVED_NAMES = new Set(["fde", "fde-engineering", "fde-starter"]);

const EXCLUDED_DIRS = new Set([
  ".git",
  "node_modules",
  ".next",
  ".cache",
  "dist",
  "coverage",
  "test-results",
  "playwright-report",
  ".pages-dist",
  "docs",
  "apps/starter/src/examples",
  "apps/starter/src/app/reviews",
  "apps/starter/src/app/todos",
  "apps/starter/src/app/components",
  "apps/starter/src/app/standards",
  "apps/starter/src/offline",
]);

const EXCLUDED_FILES = new Set([
  "apps/starter/AGENTS.md",
  "apps/starter/next-env.d.ts",
  "scripts/build-offline-demo.mjs",
  "scripts/offline-ts-loader.mjs",
  "scripts/scaffold.mjs",
  "scripts/scaffold.test.mjs",
  "scripts/check-scaffold.mjs",
  ".github/workflows/pages.yml",
  "tests/e2e/starter.spec.ts",
  "README.md",
]);

const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".mts",
  ".cts",
  ".json",
  ".md",
  ".yml",
  ".yaml",
  ".css",
  ".toml",
  ".sh",
  ".example",
  ".gitattributes",
  ".gitignore",
  ".prettierignore",
  ".editorconfig",
  ".node-version",
  ".npmrc",
]);

const TEXT_BASENAMES = new Set([
  "Dockerfile",
  "pre-commit",
  "commit-msg",
  "pre-push",
  ".mailmap",
  ".dockerignore",
  ".env.example",
  ".gitattributes",
  ".gitignore",
  ".gitleaks.toml",
  ".node-version",
  ".npmrc",
  ".prettierignore",
  ".editorconfig",
]);

const FORMAT_EXTENSIONS = new Set([".ts", ".tsx", ".mjs", ".json", ".md", ".yml", ".yaml"]);

function toPosix(relPath) {
  return relPath.replaceAll("\\", "/");
}

function isTextFile(relPosix) {
  const base = path.posix.basename(relPosix);
  if (TEXT_BASENAMES.has(base)) return true;
  return TEXT_EXTENSIONS.has(path.posix.extname(base).toLowerCase());
}

function shouldExclude(relPosix, isDirectory) {
  const base = path.posix.basename(relPosix);
  if (base === ".DS_Store") return true;
  if (base.endsWith(".tsbuildinfo") || base.endsWith(".log")) return true;
  if (/^\.env(?:\.|$)/.test(base) && !base.endsWith(".example")) return true;
  if (relPosix.startsWith(".drafts/") && base !== ".gitkeep") return true;
  if (isDirectory) {
    return EXCLUDED_DIRS.has(base) || EXCLUDED_DIRS.has(relPosix);
  }
  return EXCLUDED_FILES.has(relPosix);
}

/**
 * Parse and validate CLI arguments for `pnpm scaffold`.
 */
export function parseScaffoldArgs(argv) {
  const options = {
    targetDir: "",
    name: "",
    title: "",
    git: false,
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--name") {
      options.name = argv[++i] ?? "";
    } else if (arg === "--title") {
      options.title = argv[++i] ?? "";
    } else if (arg === "--git") {
      options.git = true;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (!options.targetDir) {
      options.targetDir = arg;
    } else {
      throw new Error(`Unexpected positional argument: ${arg}`);
    }
  }

  if (!options.targetDir.trim()) {
    throw new Error(
      'Usage: pnpm scaffold <target-dir> --name <kebab-name> --title "<display-title>" [--git] [--dry-run]',
    );
  }
  options.name = options.name.trim();
  options.title = options.title.trim();

  if (!NAME_PATTERN.test(options.name) || RESERVED_NAMES.has(options.name)) {
    throw new Error(
      `Invalid --name "${options.name}". Expected lowercase kebab-case [a-z][a-z0-9-]{1,39} and not reserved.`,
    );
  }
  if (options.title.length < 2 || options.title.length > 40) {
    throw new Error(`Invalid --title "${options.title}". Expected length between 2 and 40 chars.`);
  }

  return options;
}

const START_MARKER = /^(?:\/\/|\/\*|<!--)\s*@example:start(?:\s*\*\/|\s*-->)?\s*$/;
const END_MARKER = /^(?:\/\/|\/\*|<!--)\s*@example:end(?:\s*\*\/|\s*-->)?\s*$/;

/**
 * Strip lines enclosed by @example:start / @example:end markers.
 * Fails loudly on unmatched or nested markers so example leftovers never leak.
 */
export function stripExampleBlocks(content, filePath = "<memory>") {
  const normalized = content.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const output = [];
  let inBlock = false;
  let startLine = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (START_MARKER.test(trimmed)) {
      if (inBlock) {
        throw new Error(`Nested @example:start in ${filePath} at line ${i + 1}`);
      }
      inBlock = true;
      startLine = i + 1;
      continue;
    }
    if (END_MARKER.test(trimmed)) {
      if (!inBlock) {
        throw new Error(`Unmatched @example:end in ${filePath} at line ${i + 1}`);
      }
      inBlock = false;
      continue;
    }
    if (!inBlock) {
      output.push(lines[i]);
    }
  }

  if (inBlock) {
    throw new Error(`Unclosed @example:start in ${filePath} opened at line ${startLine}`);
  }

  return output.join("\n").replace(/\n{3,}/g, "\n\n");
}

/**
 * Rewrite technical identifiers with `--name` and display titles with `--title`.
 * Display titles are intentionally restricted to UI/README metadata files.
 */
export function rewriteProjectIdentifiers(content, filePath, { name, title }) {
  const relPosix = toPosix(filePath);
  let next = content;

  // Technical identifiers derived strictly from `--name`
  next = next.replaceAll("@fde/", `@${name}/`);
  next = next.replaceAll("fde-engineering", name);
  next = next.replaceAll("fde-starter-local", `${name}-local`);
  next = next.replaceAll("fde-starter-prod", `${name}-prod`);
  next = next.replaceAll("fde-starter", name);
  next = next.replaceAll('"fde.', `"${name}.`);
  next = next.replaceAll("`fde.", `\`${name}.`);
  next = next.replaceAll("fde\\.ui\\.", `${name}\\.ui\\.`);
  next = next.replaceAll("__Host-fde_session", `__Host-${name}_session`);

  if (relPosix === "package.json") {
    const pkg = JSON.parse(next);
    pkg.name = name;
    pkg.description = title;
    if (pkg.scripts && typeof pkg.scripts === "object") {
      delete pkg.scripts["build:demo-html"];
      delete pkg.scripts.scaffold;
      delete pkg.scripts["check:scaffold"];
    }
    return `${JSON.stringify(pkg, null, 2)}\n`;
  }

  // Display title derived strictly from `--title`
  if (relPosix === "apps/starter/src/core/brand/brand-settings.ts") {
    next = next.replace('tenantName: "合思FDE"', `tenantName: ${JSON.stringify(title)}`);
    next = next.replace('tabTitle: "合思企业工作台"', `tabTitle: ${JSON.stringify(title)}`);
  }
  if (relPosix === "apps/starter/src/app/layout.tsx") {
    next = next.replace('title: "合思企业工作台"', `title: ${JSON.stringify(title)}`);
  }

  return next;
}

function buildStarterReadme({ name, title }) {
  return `# ${title}

基于工程底座派生的新业务项目。包名与技术标识：\`${name}\`。

## 本地启动

环境：Node.js **26.13.1**、pnpm **12.23.0**（见 \`.node-version\` 和 \`packageManager\`）。

\`\`\`sh
pnpm install --frozen-lockfile
pnpm dev
\`\`\`

浏览器访问 \`http://127.0.0.1:3100\`。默认进入系统设置（\`/settings/org\`）；健康接口：\`GET /api/health\`。

## 常用检查

\`\`\`sh
pnpm format        # 格式化代码
pnpm verify        # 仓库、格式、Lint、类型、单元测试与生产构建
PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e
\`\`\`

## 目录

\`\`\`text
apps/starter/                  # Next.js 应用与路由薄层
  src/app/                     # App Router 页面与 API 路由
  src/components/              # 应用外壳与设置中心容器
  src/core/                    # 主题、品牌、用户、扩展注册与默认首页
  src/server/                  # 环境变量校验、安全工具、认证/审计/存储契约
  src/features/                # 业务模块（已内置系统设置与扩展中心）
packages/ui/                   # 独立于业务的共享 UI 与通用区块
configs/typescript/            # 严格 TypeScript 配置
deploy/                        # Dockerfile、Compose 与生产环境预检
tests/e2e/                     # Playwright 冒烟验收
docs/project-profile.md        # 项目接入档案与安全门禁记录
\`\`\`

## 交付前必读

真实登录、业务数据、API 密钥、审计与外部请求上线前，请逐项完成 [项目接入档案](docs/project-profile.md)。
`;
}

function buildProjectProfile({ name, title }) {
  return `# ${title} — 项目接入档案

- 技术标识 / 包前缀：\`${name}\` / \`@${name}/*\`
- 维护负责人：待填写
- 远端仓库：待填写

## 接入清单（上线前逐项确认）

- [ ] 身份提供方与服务端会话（禁止依赖前端状态做授权）
- [ ] 业务数据库与持久化迁移
- [ ] 对象存储驱动与短时下载签名
- [ ] API 密钥签发、哈希存储、吊销与限流
- [ ] 服务端只追加审计写入与查询授权
- [ ] 生产环境变量（\`APP_SESSION_SECRET\`、\`APP_CONFIG_ENCRYPTION_KEY\`、\`PUBLIC_BASE_URL\`、\`APP_COOKIE_SECURE=true\`）
- [ ] 初始化向导 \`/setup\` 迁移至服务端接口（当前状态仅存浏览器 \`localStorage\`）
`;
}

function buildSmokeE2E({ name, title }) {
  return `import { expect, test } from "@playwright/test";

test("默认首页跳转至组织架构并展示项目标题", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\\/settings\\/org$/);
  await expect(page.getByRole("heading", { name: "组织架构", exact: true })).toBeVisible();
  await expect(page).toHaveTitle(${JSON.stringify(title)});
});

test("初始化向导与健康检查可用", async ({ page, request }) => {
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  const body = await health.json();
  expect(body).toMatchObject({ ok: true, data: { status: "ok", service: ${JSON.stringify(name)} } });

  await page.goto("/setup");
  await expect(page.getByRole("heading", { name: "系统初始化", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "检测环境状态" }).click();
  await expect(page.getByText(/环境检测通过|环境部分就绪/)).toBeVisible();
});
`;
}

function collectFiles(sourceRoot, currentDir = sourceRoot, acc = []) {
  for (const entry of readdirSync(currentDir, { withFileTypes: true })) {
    const absPath = path.join(currentDir, entry.name);
    const relPosix = toPosix(path.relative(sourceRoot, absPath));
    if (entry.isDirectory()) {
      if (shouldExclude(relPosix, true)) continue;
      collectFiles(sourceRoot, absPath, acc);
    } else if (entry.isFile()) {
      if (shouldExclude(relPosix, false)) continue;
      acc.push(relPosix);
    }
  }
  return acc;
}

function assertTargetWritable(targetDir, sourceRoot) {
  const resolvedSource = path.resolve(sourceRoot);
  const resolvedTarget = path.resolve(targetDir);
  if (
    resolvedTarget === resolvedSource ||
    resolvedTarget.startsWith(`${resolvedSource}${path.sep}`)
  ) {
    throw new Error(`Target directory must not be inside template root: ${resolvedTarget}`);
  }
  try {
    const info = statSync(resolvedTarget);
    if (!info.isDirectory()) {
      throw new Error(`Target path exists and is not a directory: ${resolvedTarget}`);
    }
    const existing = readdirSync(resolvedTarget);
    if (existing.length > 0) {
      throw new Error(`Target directory already exists and is not empty: ${resolvedTarget}`);
    }
  } catch (error) {
    if (error && error.code !== "ENOENT") throw error;
  }
}

async function formatGeneratedFiles(targetDir, relPaths) {
  let prettier;
  try {
    prettier = await import("prettier");
  } catch {
    return;
  }
  const configPath = path.join(targetDir, "prettier.config.mjs");
  const config = (await prettier.resolveConfig(configPath)) ?? {};
  for (const relPosix of relPaths) {
    if (relPosix === "pnpm-lock.yaml" || relPosix.includes("THIRD_PARTY_LICENSES")) continue;
    const ext = path.posix.extname(relPosix).toLowerCase();
    if (!FORMAT_EXTENSIONS.has(ext)) continue;
    const absPath = path.join(targetDir, relPosix);
    const raw = readFileSync(absPath, "utf8");
    const formatted = await prettier.format(raw, { ...config, filepath: absPath });
    if (formatted !== raw) {
      writeFileSync(absPath, formatted, "utf8");
    }
  }
}

/**
 * Scaffold a clean project from the template repository.
 */
export async function scaffoldProject(options) {
  const sourceRoot = path.resolve(options.sourceRoot ?? TEMPLATE_ROOT);
  const targetDir = path.resolve(options.targetDir);
  const { name, title, git = false, dryRun = false } = options;

  if (!NAME_PATTERN.test(name) || RESERVED_NAMES.has(name)) {
    throw new Error(`Invalid project name: ${name}`);
  }
  if (!title || title.trim().length < 2 || title.trim().length > 40) {
    throw new Error(`Invalid project title: ${title}`);
  }

  assertTargetWritable(targetDir, sourceRoot);

  const relFiles = collectFiles(sourceRoot).sort();
  if (dryRun) {
    return {
      targetDir,
      copiedCount: relFiles.length,
      generatedCount: 3,
      files: relFiles,
      dryRun: true,
    };
  }

  mkdirSync(targetDir, { recursive: true });
  const writtenTextFiles = [];

  for (const relPosix of relFiles) {
    const srcPath = path.join(sourceRoot, relPosix);
    const dstPath = path.join(targetDir, relPosix);
    mkdirSync(path.dirname(dstPath), { recursive: true });

    if (isTextFile(relPosix)) {
      const raw = readFileSync(srcPath, "utf8");
      const stripped = stripExampleBlocks(raw, relPosix);
      const rewritten = rewriteProjectIdentifiers(stripped, relPosix, { name, title });
      writeFileSync(dstPath, rewritten, "utf8");
      writtenTextFiles.push(relPosix);
    } else {
      copyFileSync(srcPath, dstPath);
    }
  }

  const generatedEntries = [
    ["README.md", buildStarterReadme({ name, title })],
    ["docs/project-profile.md", buildProjectProfile({ name, title })],
    ["tests/e2e/starter.spec.ts", buildSmokeE2E({ name, title })],
  ];
  for (const [relPosix, body] of generatedEntries) {
    const dstPath = path.join(targetDir, relPosix);
    mkdirSync(path.dirname(dstPath), { recursive: true });
    writeFileSync(dstPath, body, "utf8");
    writtenTextFiles.push(relPosix);
  }

  await formatGeneratedFiles(targetDir, writtenTextFiles);

  if (git) {
    execFileSync("git", ["init", "-b", "main"], { cwd: targetDir, stdio: "inherit" });
    execFileSync("git", ["config", "core.hooksPath", ".githooks"], {
      cwd: targetDir,
      stdio: "inherit",
    });
    execFileSync("git", ["add", "-A"], { cwd: targetDir, stdio: "inherit" });
  }

  return {
    targetDir,
    copiedCount: relFiles.length,
    generatedCount: generatedEntries.length,
    files: relFiles,
    dryRun: false,
  };
}

const isDirectRun =
  typeof process.argv[1] === "string" && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  try {
    const options = parseScaffoldArgs(process.argv.slice(2));
    const result = await scaffoldProject(options);
    if (result.dryRun) {
      process.stdout.write(
        `[scaffold] DRY RUN: would copy ${result.copiedCount} files and generate ${result.generatedCount} starter files into ${result.targetDir}\n`,
      );
    } else {
      process.stdout.write(
        `[scaffold] OK: created ${options.name} (${result.copiedCount} copied + ${result.generatedCount} generated) at ${result.targetDir}\n`,
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`[scaffold] ERROR: ${message}\n`);
    process.exitCode = 1;
  }
}
