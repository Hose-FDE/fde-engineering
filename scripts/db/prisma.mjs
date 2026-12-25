import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Dual-mode Prisma runner template (SQLite for local zero-dep dev, MySQL 8 for production).
// Uses pnpm exec + execFileSync (array args) to avoid shell interpolation.
const [, , action = "generate", targetArg] = process.argv;
const target = targetArg || process.env.PRISMA_TARGET || "sqlite";

if (target !== "sqlite" && target !== "mysql") {
  console.error(`[prisma] unsupported target: ${target} (expected sqlite or mysql)`);
  process.exit(1);
}

const schemaPath =
  target === "mysql"
    ? path.resolve("prisma/schema.mysql.prisma")
    : path.resolve("prisma/schema.prisma");

if (!fs.existsSync(schemaPath)) {
  console.error(`[prisma] schema not found: ${schemaPath}`);
  process.exit(1);
}

const argsByAction = {
  generate: ["exec", "prisma", "generate", "--schema", schemaPath],
  push: ["exec", "prisma", "db", "push", "--schema", schemaPath, "--accept-data-loss=false"],
  deploy: ["exec", "prisma", "migrate", "deploy", "--schema", schemaPath],
  status: ["exec", "prisma", "migrate", "status", "--schema", schemaPath],
};

const args = argsByAction[action];
if (!args) {
  console.error(`[prisma] unknown action: ${action} (expected generate|push|deploy|status)`);
  process.exit(1);
}

console.log(`[prisma] target=${target} action=${action}`);
execFileSync("pnpm", args, { stdio: "inherit" });
