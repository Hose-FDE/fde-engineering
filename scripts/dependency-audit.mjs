import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const exceptionsPath = new URL("../.github/dependency-audit-exceptions.json", import.meta.url);
const HIGH_OR_CRITICAL = new Set(["high", "critical"]);

export function parseExceptions(raw, today = new Date().toISOString().slice(0, 10)) {
  const value = JSON.parse(raw);
  if (!Array.isArray(value)) throw new Error("Audit exceptions must be a JSON array");

  const keys = new Set();
  for (const item of value) {
    if (
      !item ||
      typeof item.package !== "string" ||
      !item.package ||
      typeof item.advisory !== "string" ||
      !item.advisory ||
      typeof item.expiresOn !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(item.expiresOn) ||
      typeof item.reason !== "string" ||
      !item.reason.trim()
    ) {
      throw new Error("Each audit exception requires package, advisory, expiresOn, and reason");
    }
    const expiry = new Date(`${item.expiresOn}T00:00:00Z`);
    if (
      !Number.isFinite(expiry.getTime()) ||
      expiry.toISOString().slice(0, 10) !== item.expiresOn
    ) {
      throw new Error(`Invalid audit exception expiry date for ${item.package}`);
    }
    if (item.expiresOn < today) throw new Error(`Expired audit exception for ${item.package}`);

    const key = `${item.package}\0${item.advisory}`;
    if (keys.has(key)) throw new Error(`Duplicate audit exception for ${item.package}`);
    keys.add(key);
  }
  return value;
}

function advisoryIdentifier(value) {
  if (typeof value === "number") return String(value);
  const text = typeof value === "string" ? value : `${value?.url ?? ""} ${value?.title ?? ""}`;
  const match = text.match(/(?:GHSA-[A-Za-z0-9-]+|CVE-\d{4}-\d+)/i);
  return match?.[0]?.toUpperCase() ?? (typeof value?.url === "string" ? value.url : "");
}

function collectHighFindings(report) {
  const findings = [];
  for (const advisory of Object.values(report.advisories ?? {})) {
    if (HIGH_OR_CRITICAL.has(String(advisory.severity).toLowerCase())) {
      findings.push({
        package: advisory.module_name,
        advisory: advisoryIdentifier(advisory.url) || String(advisory.id),
        severity: advisory.severity,
      });
    }
  }
  for (const [packageName, vulnerability] of Object.entries(report.vulnerabilities ?? {})) {
    if (!HIGH_OR_CRITICAL.has(String(vulnerability.severity).toLowerCase())) continue;
    const directAdvisory = (vulnerability.via ?? []).find((item) => typeof item === "object");
    findings.push({
      package: packageName,
      advisory:
        advisoryIdentifier(directAdvisory) ||
        (typeof vulnerability.url === "string" ? advisoryIdentifier(vulnerability.url) : ""),
      severity: vulnerability.severity,
    });
  }
  return findings;
}

function runAudit() {
  const result = spawnSync("pnpm", ["audit", "--prod", "--json"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  let report;
  try {
    report = JSON.parse(result.stdout);
  } catch {
    throw new Error("pnpm audit did not return valid JSON");
  }
  if (result.status !== 0 && !report.advisories && !report.vulnerabilities) {
    throw new Error("pnpm audit failed before returning an advisory report");
  }
  return report;
}

export function evaluateFindings(findings, exceptions) {
  const activeExceptions = new Set(exceptions.map((item) => `${item.package}\0${item.advisory}`));
  const unexcepted = findings.filter(
    (item) => !activeExceptions.has(`${item.package}\0${item.advisory}`),
  );
  const staleExceptions = exceptions.filter(
    (item) =>
      !findings.some(
        (finding) => finding.package === item.package && finding.advisory === item.advisory,
      ),
  );

  if (staleExceptions.length > 0) {
    throw new Error(`Remove stale audit exception for ${staleExceptions[0].package}`);
  }
  if (unexcepted.length > 0) {
    const first = unexcepted[0];
    throw new Error(
      `Blocked ${unexcepted.length} high or critical production advisory(s); first: ${first.package} ${first.advisory} (${first.severity})`,
    );
  }
  return unexcepted;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const exceptions = parseExceptions(readFileSync(exceptionsPath, "utf8"));
    const findings = collectHighFindings(runAudit());
    evaluateFindings(findings, exceptions);
    process.stdout.write(
      "[dependency-audit] No unexcepted high or critical production advisories.\n",
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown audit failure";
    process.stderr.write(`[dependency-audit] ${message}\n`);
    process.exitCode = 1;
  }
}
