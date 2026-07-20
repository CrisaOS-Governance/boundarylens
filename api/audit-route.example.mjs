/**
 * Integration placeholder only.
 *
 * This file intentionally contains no provider SDK and no API key.
 * Replace `modelAnalysis` with a validated server-side structured-output call.
 */

import { auditAnswer } from "../src/audit-engine.mjs";

export async function handleAuditRequest(requestBody) {
  const { answer, evidence = "", context = "general" } = requestBody ?? {};

  // Current safe fallback: deterministic local engine.
  const result = auditAnswer({ answer, evidence, context });

  // Future integration seam:
  // const modelAnalysis = await callStructuredModel({ answer, evidence, context });
  // const validated = validateAgainstSchema(modelAnalysis);
  // const scored = calculateScoresInApplicationCode(validated);

  return {
    status: 200,
    body: result
  };
}
