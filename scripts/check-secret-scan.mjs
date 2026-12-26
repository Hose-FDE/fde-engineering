import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const gitleaks = process.env.GITLEAKS_BIN || "gitleaks";
const fixtureRoot = mkdtempSync(join(tmpdir(), "fde-secret-scan-"));
const fakeToken = `github_pat_${randomBytes(64).toString("hex").slice(0, 82)}`;

function scan(path) {
  return spawnSync(
    gitleaks,
    [
      "dir",
      "--config",
      ".gitleaks.toml",
      "--redact=100",
      "--exit-code",
      "1",
      "--no-banner",
      "--log-level",
      "error",
      path,
    ],
    { encoding: "utf8", maxBuffer: 1024 * 1024 },
  );
}

try {
  const cleanDir = join(fixtureRoot, "clean");
  const leakDir = join(fixtureRoot, "leak");
  mkdirSync(cleanDir);
  mkdirSync(leakDir);
  writeFileSync(join(cleanDir, "sample.txt"), "ordinary example text\n");
  writeFileSync(join(leakDir, "sample.txt"), `TEST_CANARY=${fakeToken}\n`);

  const cleanResult = scan(cleanDir);
  assert.equal(cleanResult.error, undefined, "gitleaks could not scan a clean fixture");
  assert.equal(cleanResult.status, 0, "gitleaks rejected a clean fixture");

  const leakResult = scan(leakDir);
  assert.equal(leakResult.error, undefined, "gitleaks could not scan a leak fixture");
  assert.equal(leakResult.status, 1, "gitleaks did not block a canary credential");
  assert.equal(
    `${leakResult.stdout}${leakResult.stderr}`.includes(fakeToken),
    false,
    "gitleaks output exposed the canary credential",
  );
  process.stdout.write(
    "[secret-scan] Clean and canary fixtures behaved as expected; output was redacted.\n",
  );
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown scanner fixture failure";
  process.stderr.write(`[secret-scan] ${message}\n`);
  process.exitCode = 1;
} finally {
  rmSync(fixtureRoot, { recursive: true, force: true });
}
