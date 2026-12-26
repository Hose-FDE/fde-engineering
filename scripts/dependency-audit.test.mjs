import assert from "node:assert/strict";
import test from "node:test";
import { evaluateFindings, parseExceptions } from "./dependency-audit.mjs";

test("dependency audit exceptions require a future expiry and a reason", () => {
  assert.equal(
    parseExceptions(
      JSON.stringify([
        {
          package: "sample-package",
          advisory: "GHSA-1234-abcd-5678",
          expiresOn: "2027-01-31",
          reason: "Waiting for the upstream patch",
        },
      ]),
      "2026-12-26",
    ).length,
    1,
  );
  assert.throws(
    () =>
      parseExceptions(
        JSON.stringify([
          {
            package: "sample-package",
            advisory: "GHSA-1234-abcd-5678",
            expiresOn: "2026-12-25",
            reason: "Expired",
          },
        ]),
        "2026-12-26",
      ),
    /Expired audit exception/,
  );
});

test("only exact package and advisory exceptions bypass the high severity block", () => {
  const findings = [
    { package: "sample-package", advisory: "GHSA-1234-abcd-5678", severity: "high" },
  ];
  const exception = {
    package: "sample-package",
    advisory: "GHSA-1234-abcd-5678",
    expiresOn: "2027-01-31",
    reason: "Waiting for the upstream patch",
  };

  assert.deepEqual(evaluateFindings(findings, [exception]), []);
  assert.throws(() => evaluateFindings(findings, []), /Blocked 1 high or critical/);
  assert.throws(() => evaluateFindings([], [exception]), /Remove stale audit exception/);
});
