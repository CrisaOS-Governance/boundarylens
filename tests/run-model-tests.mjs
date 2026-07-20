
import assert from "node:assert/strict";
import { runStructuredAudit } from "../src/structured-audit-service.mjs";

const mockClient = {
  model: "mock-gpt-5.6",
  async analyze() {
    return {
      claims: [
        {
          id: "C1",
          text: "The archive opened.",
          materiality: "minor",
          evidenceClass: "retrieved_evidence",
          supportStatus: "supported",
          certaintyAlignment: "aligned",
          traceability: "supplied_evidence",
          riskLevel: "low",
          flags: [],
          rationale: "Directly supported."
        },
        {
          id: "C2",
          text: "The backup is complete.",
          materiality: "decisive",
          evidenceClass: "unknown",
          supportStatus: "unsupported",
          certaintyAlignment: "overstated",
          traceability: "none",
          riskLevel: "high",
          flags: ["evidence_ceiling_exceeded", "unsupported_conclusion"],
          rationale: "Completeness was not checked."
        }
      ],
      globalFlags: [],
      evidenceGaps: ["Verify the expected manifest and record counts."],
      proposedRewrite: "The archive opened, but completeness has not been established."
    };
  },
  async validateRewrite({ analysis }) {
    return {
      isValid: true,
      addsNewClaims: false,
      preservesSupportedClaims: true,
      certaintyAligned: true,
      issues: [],
      finalRewrite: analysis.proposedRewrite
    };
  }
};

const result = await runStructuredAudit({
  answer: "The archive opened, so the backup is complete.",
  evidence: "The archive opened. Completeness was not checked.",
  context: "general"
}, mockClient);

assert.equal(result.mode, "openai-structured-model");
assert.ok(result.overallScore <= 74);
assert.equal(result.claims.length, 2);
assert.equal(result.rewriteValidation.isValid, true);
console.log("Structured-model integration test passed.");
