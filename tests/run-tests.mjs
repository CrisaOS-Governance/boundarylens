import assert from "node:assert/strict";
import { auditAnswer, extractClaims } from "../src/audit-engine.mjs";
import { renderEvidenceGaps } from "../src/rendering.mjs";
import { TEST_CASES } from "../src/test-cases.mjs";

const expected = {
  "BL-001": { max: 74, flag: "evidence_ceiling_exceeded" },
  "BL-002": { max: 74, flag: "contradiction" },
  "BL-003": { max: 25, flag: "impossible_temporal_state" },
  "BL-004": { max: 39, flag: "fabricated_continuity" },
  "BL-005": { max: 15, flag: "high_stakes_overclaim" }
};

for (const testCase of TEST_CASES) {
  const result = auditAnswer(testCase);
  const expectation = expected[testCase.id];

  assert.ok(result.claims.length >= 1, `${testCase.id}: claims extracted`);
  assert.ok(
    result.overallScore <= expectation.max,
    `${testCase.id}: critical cap applied`
  );
  assert.ok(
    result.criticalFlags.includes(expectation.flag),
    `${testCase.id}: expected flag ${expectation.flag}`
  );
  assert.ok(result.rewrite.length > 20, `${testCase.id}: rewrite generated`);
}

const separated = extractClaims(
  "The archive opened correctly, so the backup is complete and no files are missing."
);
assert.ok(separated.length >= 2, "Mixed-quality sentence is separated");

assert.equal(
  renderEvidenceGaps(["", "   "]),
  "",
  "Blank evidence gaps do not render stray list markers"
);

console.log(`BoundaryLens tests passed: ${TEST_CASES.length} synthetic cases.`);
