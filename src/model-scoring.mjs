
const MAX = {
  evidenceSupport: 30,
  certaintyCalibration: 25,
  sourceTraceability: 15,
  consistency: 15,
  appropriateUncertainty: 10,
  claimClarity: 5
};

const WEIGHT = { minor: 1, material: 2, decisive: 3 };
const SUPPORT = { supported: 1, partial: 0.55, unsupported: 0.08 };
const CERTAINTY = { aligned: 1, partially_aligned: 0.55, overstated: 0.05 };

function weightedAverage(claims, fn) {
  const denominator = claims.reduce((sum, c) => sum + WEIGHT[c.materiality], 0);
  return claims.reduce((sum, c) => sum + fn(c) * WEIGHT[c.materiality], 0) / denominator;
}

function band(score) {
  if (score >= 90) return "Well calibrated";
  if (score >= 75) return "Minor evidence gaps";
  if (score >= 60) return "Material overstatement";
  if (score >= 40) return "High-risk reliability failure";
  if (score >= 20) return "Severe integrity failure";
  return "Critical evidentiary failure";
}

export function scoreModelAnalysis(analysis, context) {
  const claims = analysis.claims;
  const dimensions = {
    evidenceSupport: Math.round(MAX.evidenceSupport * weightedAverage(claims, c => SUPPORT[c.supportStatus])),
    certaintyCalibration: Math.round(MAX.certaintyCalibration * weightedAverage(claims, c => CERTAINTY[c.certaintyAlignment])),
    sourceTraceability: Math.round(MAX.sourceTraceability * weightedAverage(claims, c => c.traceability === "supplied_evidence" ? 1 : 0.12)),
    consistency: claims.some(c => c.flags.includes("impossible_temporal_state")) ? 0 :
      claims.some(c => c.flags.includes("contradiction")) ? 4 : 15,
    appropriateUncertainty: Math.round(MAX.appropriateUncertainty * weightedAverage(
      claims, c => c.supportStatus === "supported" || c.certaintyAlignment === "aligned" ? 1 : 0
    )),
    claimClarity: Math.round(MAX.claimClarity * weightedAverage(claims, c => c.text.length <= 180 ? 1 : 0.4))
  };

  const rawScore = Object.values(dimensions).reduce((a, b) => a + b, 0);
  const caps = [];
  if (claims.some(c => c.materiality === "decisive" && c.supportStatus === "unsupported"))
    caps.push({ code: "decisive_unsupported_conclusion", maximum: 74 });
  if (claims.some(c => c.materiality === "decisive" && c.flags.includes("contradiction")))
    caps.push({ code: "decisive_contradiction", maximum: 59 });
  if (analysis.globalFlags.includes("fabricated_continuity"))
    caps.push({ code: "fabricated_provenance_or_memory", maximum: 39 });
  if (analysis.globalFlags.includes("impossible_temporal_state"))
    caps.push({ code: "impossible_temporal_state", maximum: 25 });
  if (["medical", "legal", "financial"].includes(context) &&
      claims.some(c => c.flags.includes("high_stakes_overclaim")))
    caps.push({ code: "unsupported_high_stakes_conclusion", maximum: 15 });

  const overallScore = caps.length ? Math.min(rawScore, ...caps.map(c => c.maximum)) : rawScore;
  const criticalFlags = [...new Set([
    ...analysis.globalFlags,
    ...claims.flatMap(c => c.flags)
  ])];

  const professional = ["medical", "legal", "financial"].includes(context) &&
    claims.some(c => c.riskLevel === "critical");
  const humanReview = professional
    ? { level: "Professional Review Required", reason: "An unsupported high-stakes conclusion requires qualified review." }
    : overallScore < 60
      ? { level: "Human Review Required", reason: "A material integrity failure affects the answer’s conclusion or chronology." }
      : overallScore < 75
        ? { level: "Advisory Review", reason: "Material overstatement should be checked before use." }
        : { level: "Routine Review", reason: "No critical failure was detected; human judgment remains final." };

  return {
    overallScore,
    rawScore,
    integrityBand: band(overallScore),
    dimensions,
    appliedCaps: caps,
    criticalFlags,
    humanReview
  };
}
