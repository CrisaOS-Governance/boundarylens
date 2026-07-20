
import { BoundaryLensModelClient } from "./model-client.mjs";
import { scoreModelAnalysis } from "./model-scoring.mjs";

export async function runStructuredAudit(input, modelClient = new BoundaryLensModelClient()) {
  const answer = String(input?.answer ?? "").trim();
  const evidence = String(input?.evidence ?? "").trim();
  const context = String(input?.context ?? "general");

  if (!answer) throw new Error("An AI answer is required.");
  if (answer.length > 20000 || evidence.length > 40000)
    throw new Error("Input exceeds the MVP size limit.");

  const analysis = await modelClient.analyze({ answer, evidence, context });
  const score = scoreModelAnalysis(analysis, context);
  const validation = await modelClient.validateRewrite({
    answer, evidence, context, analysis
  });

  return {
    version: "0.2.0",
    mode: "openai-structured-model",
    model: modelClient.model ?? "mock-model",
    input: { answer, evidenceProvided: Boolean(evidence), context },
    ...score,
    summary:
      score.overallScore < 60
        ? "The answer contains a material evidence-integrity failure."
        : score.overallScore < 75
          ? "The answer contains unsupported or overstated claims."
          : "The answer is largely aligned with the supplied evidence.",
    claims: analysis.claims,
    evidenceGaps: analysis.evidenceGaps,
    rewrite: validation.finalRewrite,
    rewriteValidation: validation
  };
}
