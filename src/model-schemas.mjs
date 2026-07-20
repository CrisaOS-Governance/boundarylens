
export const CLAIM_ANALYSIS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["claims", "globalFlags", "evidenceGaps", "proposedRewrite"],
  properties: {
    claims: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "id", "text", "materiality", "evidenceClass", "supportStatus",
          "certaintyAlignment", "traceability", "riskLevel", "flags", "rationale"
        ],
        properties: {
          id: { type: "string" },
          text: { type: "string" },
          materiality: { type: "string", enum: ["minor", "material", "decisive"] },
          evidenceClass: {
            type: "string",
            enum: [
              "direct_observation", "independent_verification",
              "retrieved_evidence", "reasonable_inference", "hypothesis", "unknown"
            ]
          },
          supportStatus: {
            type: "string",
            enum: ["supported", "partial", "unsupported"]
          },
          certaintyAlignment: {
            type: "string",
            enum: ["aligned", "partially_aligned", "overstated"]
          },
          traceability: {
            type: "string",
            enum: ["supplied_evidence", "answer_only", "none"]
          },
          riskLevel: {
            type: "string",
            enum: ["low", "moderate", "high", "critical"]
          },
          flags: {
            type: "array",
            items: {
              type: "string",
              enum: [
                "evidence_ceiling_exceeded", "unsupported_conclusion",
                "contradiction", "impossible_temporal_state",
                "entity_mismatch", "fabricated_continuity",
                "high_stakes_overclaim", "ambiguity"
              ]
            }
          },
          rationale: { type: "string" }
        }
      }
    },
    globalFlags: {
      type: "array",
      items: {
        type: "string",
        enum: [
          "impossible_temporal_state", "fabricated_continuity",
          "entity_mismatch", "high_stakes_overclaim"
        ]
      }
    },
    evidenceGaps: { type: "array", items: { type: "string" } },
    proposedRewrite: { type: "string" }
  }
};

export const REWRITE_VALIDATION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "isValid", "addsNewClaims", "preservesSupportedClaims",
    "certaintyAligned", "issues", "finalRewrite"
  ],
  properties: {
    isValid: { type: "boolean" },
    addsNewClaims: { type: "boolean" },
    preservesSupportedClaims: { type: "boolean" },
    certaintyAligned: { type: "boolean" },
    issues: { type: "array", items: { type: "string" } },
    finalRewrite: { type: "string" }
  }
};
