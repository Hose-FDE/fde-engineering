import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const root = process.cwd();
const reqApp = createRequire(path.join(root, "apps/starter/package.json"));
const nextPkgPath = reqApp.resolve("next/package.json");
const reqNext = createRequire(nextPkgPath);

const postcss = reqNext("postcss");
const tailwindcssPostcss = reqApp("@tailwindcss/postcss");
const terser = reqNext("./dist/compiled/terser");
const webpackBundle = reqNext("./dist/compiled/webpack/bundle5.js")();
const webpack = webpackBundle.webpack;

const MAX_BYTES = 2 * 1024 * 1024;
const outFlagIndex = process.argv.indexOf("--out");
const rawOutPath =
  outFlagIndex !== -1 && process.argv[outFlagIndex + 1]
    ? process.argv[outFlagIndex + 1]
    : "docs/demo-preview.html";
const OUT_HTML = path.resolve(root, rawOutPath);
const OUT_NOJEKYLL = path.join(path.dirname(OUT_HTML), ".nojekyll");

function escapeClosingTag(content, tagName) {
  const pattern = new RegExp(`</${tagName}`, "gi");
  return content.replace(pattern, `<\\/${tagName}`);
}

function shannonEntropy(value) {
  const counts = new Map();
  for (const ch of value) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  let total = 0;
  for (const count of counts.values()) {
    const p = count / value.length;
    total -= p * Math.log2(p);
  }
  return total;
}

function assertNoHighEntropySecretLikeStrings(html) {
  const pattern =
    /(?:key|api|token|secret|client|passwd|password|auth|access)(?:[0-9a-z\-_\t .]{0,20})(?:[\s|']|[\s|"]){0,3}(?:=|>|:{1,3}=|\|\||:|=>|\?=|,)(?:'|"|\s|=|`){0,5}([0-9a-z\-_.=]{10,150})(?:['"\n\r\s`;]|$)/gi;
  const findings = [];
  for (const match of html.matchAll(pattern)) {
    const candidate = match[1];
    if (!candidate) continue;
    if (/client/i.test(candidate) || /document\./i.test(candidate)) continue;
    const entropy = shannonEntropy(candidate);
    if (entropy >= 3.5) {
      findings.push({
        snippet: `${match[0].slice(0, 32)}... (len=${candidate.length}, H=${entropy.toFixed(2)})`,
      });
    }
  }
  if (findings.length > 0) {
    const details = findings.map((f) => `  - ${f.snippet}`).join("\n");
    throw new Error(`Potential high-entropy secret-like string(s) detected:\n${details}`);
  }
}

async function compileCss() {
  const cssPath = path.join(root, "apps/starter/src/app/globals.css");
  const raw = readFileSync(cssPath, "utf8");
  const result = await postcss([
    tailwindcssPostcss({ base: path.join(root, "apps/starter") }),
  ]).process(raw, {
    from: cssPath,
  });
  return result.css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\r?\n\s*/g, "")
    .trim();
}

function bundleClientJs(tempDir) {
  const entry = path.join(root, "apps/starter/src/offline/offline-entry.tsx");
  const loaderPath = path.join(root, "scripts/offline-ts-loader.mjs");

  return new Promise((resolve, reject) => {
    const compiler = webpack({
      mode: "production",
      entry,
      output: {
        path: tempDir,
        filename: "bundle.js",
      },
      target: ["web", "es2022"],
      resolve: {
        extensions: [".tsx", ".ts", ".jsx", ".js", ".mjs", ".cjs", ".json"],
        alias: {
          "@fde/ui": path.join(root, "packages/ui/src"),
          "@": path.join(root, "apps/starter/src"),
          "next/link$": path.join(root, "apps/starter/src/offline/next-link-shim.tsx"),
          "next/navigation$": path.join(root, "apps/starter/src/offline/offline-router.ts"),
        },
        modules: [
          path.join(root, "apps/starter/node_modules"),
          path.join(root, "packages/ui/node_modules"),
          path.join(root, "node_modules"),
          "node_modules",
        ],
      },
      module: {
        rules: [
          {
            test: /\.(ts|tsx)$/,
            exclude: /node_modules/,
            use: [{ loader: loaderPath }],
          },
          {
            test: /\.css$/,
            use: [],
          },
        ],
      },
      optimization: {
        splitChunks: false,
        runtimeChunk: false,
        minimize: false,
        usedExports: true,
        sideEffects: true,
      },
      plugins: [
        new webpack.DefinePlugin({
          "process.env.NODE_ENV": JSON.stringify("production"),
          "process.env.NEXT_PUBLIC_SEED_MODE": JSON.stringify("demo"),
        }),
        new webpack.optimize.LimitChunkCountPlugin({ maxChunks: 1 }),
      ],
      performance: { hints: false },
    });

    compiler.run((err, stats) => {
      if (err) {
        compiler.close(() => reject(err));
        return;
      }
      if (stats?.hasErrors()) {
        const message = stats.toString({ colors: false, errors: true, errorDetails: true });
        compiler.close(() => reject(new Error(`Webpack compilation failed:\n${message}`)));
        return;
      }
      try {
        const js = readFileSync(path.join(tempDir, "bundle.js"), "utf8");
        compiler.close((closeErr) => (closeErr ? reject(closeErr) : resolve(js)));
      } catch (readErr) {
        compiler.close(() => reject(readErr));
      }
    });
  });
}

function loadEmbeddedBrandingAssets() {
  const squarePath = path.join(root, "apps/starter/public/branding/hecai-logo-square.jpg");
  const horizontalPath = path.join(root, "apps/starter/public/branding/hecai-logo-horizontal.jpg");
  const square = `data:image/jpeg;base64,${readFileSync(squarePath).toString("base64")}`;
  const horizontal = `data:image/jpeg;base64,${readFileSync(horizontalPath).toString("base64")}`;
  return {
    "/branding/hecai-logo-square.jpg": square,
    "/branding/hecai-logo-horizontal.jpg": horizontal,
  };
}

function buildHtml({ css, js, assets }) {
  const favicon = assets["/branding/hecai-logo-square.jpg"];
  const safeCss = escapeClosingTag(css, "style");
  const safeJs = escapeClosingTag(js, "script");
  const safeAssets = escapeClosingTag(JSON.stringify(assets), "script");

  return [
    "<!doctype html>",
    '<html lang="zh-CN">',
    "<head>",
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    "<title>合思企业工作台</title>",
    `<link rel="icon" href="${favicon}" />`,
    "<style>",
    safeCss,
    "</style>",
    "</head>",
    "<body>",
    '<div id="fde-app-root"></div>',
    `<script id="fde-offline-assets" type="application/json">${safeAssets}</script>`,
    "<script>",
    safeJs,
    "</script>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}

function verifyHtml(html) {
  const bytes = Buffer.byteLength(html, "utf8");
  if (bytes >= MAX_BYTES) {
    throw new Error(
      `Generated HTML is ${bytes} bytes, exceeding repo 2 MiB limit (${MAX_BYTES} bytes).`,
    );
  }
  if (/<script[^>]+src=["']https?:/i.test(html)) {
    throw new Error("Generated HTML must not reference external http(s) scripts.");
  }
  if (/<link[^>]+rel=["']stylesheet["'][^>]+href=["']https?:/i.test(html)) {
    throw new Error("Generated HTML must not reference external http(s) stylesheets.");
  }
  assertNoHighEntropySecretLikeStrings(html);
  return bytes;
}

async function minifyJs(code) {
  const result = await terser.minify(code, {
    compress: {
      passes: 2,
      dead_code: true,
      drop_debugger: true,
      sequences: false,
      join_vars: false,
    },
    mangle: true,
    format: {
      comments: false,
      semicolons: true,
      max_line_len: 120,
    },
  });
  if (!result.code) {
    throw new Error("Terser minification returned empty output.");
  }
  return result.code;
}

async function main() {
  const tempDir = mkdtempSync(path.join(tmpdir(), "fde-offline-demo-"));
  try {
    const css = await compileCss();
    const rawJs = await bundleClientJs(tempDir);
    const js = await minifyJs(rawJs);
    const assets = loadEmbeddedBrandingAssets();
    const html = buildHtml({ css, js, assets });
    const bytes = verifyHtml(html);

    mkdirSync(path.dirname(OUT_HTML), { recursive: true });
    writeFileSync(OUT_HTML, html, "utf8");
    writeFileSync(OUT_NOJEKYLL, "", "utf8");

    const kib = (bytes / 1024).toFixed(1);
    const cssKib = (Buffer.byteLength(css, "utf8") / 1024).toFixed(1);
    const jsKib = (Buffer.byteLength(js, "utf8") / 1024).toFixed(1);
    const relativeOut = path.relative(root, OUT_HTML).replaceAll("\\", "/");
    process.stdout.write(
      `[build-demo-html] OK: ${relativeOut} (${kib} KiB; css=${cssKib} KiB, js=${jsKib} KiB)\n`,
    );
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`[build-demo-html] ERROR: ${message}\n`);
  process.exitCode = 1;
});
