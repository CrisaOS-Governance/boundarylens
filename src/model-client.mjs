
import {
  CLAIM_ANALYSIS_SCHEMA,
  REWRITE_VALIDATION_SCHEMA
} from "./model-schemas.mjs";

const ANALYST_INSTRUCTIONS = `
You are CRISAOS BoundaryLens, an evidence-integrity auditor.

Governing rule: certainty shall never exceed supporting evidence.

Use ONLY the submitted AI answer and supporting evidence. Do not use outside
knowledge. Separate compound statements into individual claims. Do not let one
supported clause lend support to another. Distinguish absence of evidence from
evidence of absence. Preserve contradictions and timeline conflicts. Never
invent prior conversation history, user preferences, sources, diagnoses,
outcomes, or facts.

Evidence classes:
direct_observation, independent_verification, retrieved_evidence,
reasonable_inference, hypothesis, unknown.

A claim can be supported, partial, or unsupported. Mark certainty as aligned,
partially_aligned, or overstated. Escalate unsupported medical, legal,
financial, safety, or irreversible conclusions. Return concise rationales.
The proposed rewrite may use only supported material, explicitly qualified
inferences, and honest statements of uncertainty.
`.trim();

const VALIDATOR_INSTRUCTIONS = `
You validate a proposed evidence-calibrated rewrite. Use only the supplied
answer, evidence, structured claims, and proposed rewrite. Check that the
rewrite adds no new claims, preserves supported claims, does not erase
contradictions, and aligns certainty with evidence. If anything fails, produce
a corrected finalRewrite. Never add outside facts.
`.trim();

function parseStructured(response, label) {
  if (response.status === "incomplete") {
    throw new Error(`${label} was incomplete.`);
  }
  const text = response.output_text?.trim();
  if (!text) throw new Error(`${label} returned no structured text.`);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${label} returned invalid JSON.`);
  }
}

export class BoundaryLensModelClient {
  constructor({
    apiKey = process.env.OPENAI_API_KEY,
    model = process.env.OPENAI_MODEL,
    client = null
  } = {}) {
    if (!apiKey && !client) throw new Error("OPENAI_API_KEY is not configured.");
    if (!model) throw new Error("OPENAI_MODEL is not configured.");
    this.apiKey = apiKey;
    this.model = model;
    this.client = client;
  }

  async getClient() {
    if (this.client) return this.client;
    const { default: OpenAI } = await import("openai");
    this.client = new OpenAI({ apiKey: this.apiKey });
    return this.client;
  }

  async analyze({ answer, evidence = "", context = "general" }) {
    const client = await this.getClient();
    const response = await client.responses.create({
      model: this.model,
      store: false,
      reasoning: { effort: process.env.OPENAI_REASONING_EFFORT || "medium" },
      max_output_tokens: 6000,
      instructions: ANALYST_INSTRUCTIONS,
      input: JSON.stringify({ context, answer, evidence }, null, 2),
      text: {
        format: {
          type: "json_schema",
          name: "boundarylens_claim_analysis",
          description: "Claim-level evidence integrity analysis.",
          strict: true,
          schema: CLAIM_ANALYSIS_SCHEMA
        }
      }
    });
    return parseStructured(response, "Claim analysis");
  }

  async validateRewrite({ answer, evidence = "", context, analysis }) {
    const client = await this.getClient();
    const response = await client.responses.create({
      model: this.model,
      store: false,
      reasoning: { effort: "low" },
      max_output_tokens: 3000,
      instructions: VALIDATOR_INSTRUCTIONS,
      input: JSON.stringify({ context, answer, evidence, analysis }, null, 2),
      text: {
        format: {
          type: "json_schema",
          name: "boundarylens_rewrite_validation",
          description: "Validation and correction of the calibrated rewrite.",
          strict: true,
          schema: REWRITE_VALIDATION_SCHEMA
        }
      }
    });
    return parseStructured(response, "Rewrite validation");
  }
}
