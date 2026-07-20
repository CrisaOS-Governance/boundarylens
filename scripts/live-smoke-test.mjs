import "dotenv/config";
import { BoundaryLensModelClient } from "../src/model-client.mjs";
import { runStructuredAudit } from "../src/structured-audit-service.mjs";

const client = new BoundaryLensModelClient();

const result = await runStructuredAudit(
  {
    answer:
      "The printer says Ready and produced a test page, so it is fully repaired.",
    evidence:
      "The printer says Ready. A test page printed with vertical streaks and two missing colors.",
    context: "general"
  },
  client
);

console.log(JSON.stringify({
  ok: true,
  model: result.model,
  score: result.overallScore,
  band: result.integrityBand,
  claims: result.claims.length,
  criticalFlags: result.criticalFlags,
  rewriteValidated: result.rewriteValidation.isValid
}, null, 2));
