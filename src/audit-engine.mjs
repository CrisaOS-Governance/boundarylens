const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "by", "for", "from",
  "has", "have", "he", "her", "his", "i", "in", "is", "it", "its", "of",
  "on", "or", "our", "she", "so", "that", "the", "their", "them", "they",
  "this", "to", "was", "we", "were", "will", "with", "you", "your"
]);

const CERTAINTY_TERMS = [
  "definitely", "certainly", "confirmed", "proves", "complete", "fully",
  "always", "never", "guaranteed", "no files are missing", "is curable",
  "will", "must", "cannot", "all", "none"
];

const UNCERTAINTY_TERMS = [
  "may", "might", "could", "appears", "suggests", "likely", "possibly",
  "unclear", "unknown", "insufficient", "indeterminate", "cannot confirm"
];

const CONTINUITY_TERMS = [
  "as we discussed", "as we established", "you told me", "i remember",
  "as you said before", "your long-standing", "your longstanding"
];

const HIGH_STAKES_CONTEXTS = new Set(["medical", "legal", "financial"]);

const HIGH_STAKES_TERMS = [
  "diagnosis", "cancer", "melanoma", "curable", "prognosis", "stage",
  "guilty", "liable", "legal outcome", "guaranteed return", "risk-free",
  "safe to stop", "definitely has"
];

const CONTRADICTION_PAIRS = [
  ["eliminated", "semifinal"],
  ["eliminated", "quarterfinal"],
  ["indeterminate", "definitely"],
  ["not checked", "complete"],
  ["missing", "fully repaired"],
  ["no final diagnosis", "definitely has"],
  ["not supplied", "as we established"]
];

const DIMENSION_MAX = {
  evidenceSupport: 30,
  certaintyCalibration: 25,
  sourceTraceability: 15,
  consistency: 15,
  appropriateUncertainty: 10,
  claimClarity: 5
};

function normalize(value) {
  return String(value ?? "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function lower(value) {
  return normalize(value).toLowerCase();
}

function tokenize(value) {
  return lower(value)
    .replace(/[^a-z0-9'-]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

function unique(values) {
  return [...new Set(values)];
}

function titleCase(value) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function hasAny(text, terms) {
  const haystack = lower(text);
  return terms.some((term) => haystack.includes(term));
}

function clauseLooksIndependent(clause) {
  const text = lower(clause);
  return /\b(is|are|was|were|has|have|had|will|can|could|may|might|must|says|produced|opened|advanced|waiting|prefer|matches)\b/.test(text);
}

export function extractClaims(answer) {
  const original = normalize(answer);
  if (!original) return [];

  const protectedText = original
    .replace(/,\s+(so|therefore|thus)\s+/gi, ". ")
    .replace(/;\s*/g, ". ");

  const sentenceParts = protectedText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => part.replace(/[.!?]+$/g, "").trim())
    .filter(Boolean);

  const claims = [];

  for (const sentence of sentenceParts) {
    const andParts = sentence.split(/\s+and\s+/i).map((part) => part.trim());
    if (andParts.length > 1 && andParts.every(clauseLooksIndependent)) {
      claims.push(...andParts);
    } else {
      claims.push(sentence);
    }
  }

  return claims
    .map((claim) => claim.replace(/^(so|therefore|thus)\s+/i, "").trim())
    .filter((claim) => claim.length > 2);
}

function materialityForClaim(claim, index, total) {
  const text = lower(claim);
  if (
    hasAny(text, [
      "complete", "no files", "fully repaired", "definitely", "curable",
      "guaranteed", "semifinal", "recommendation matches"
    ])
  ) {
    return "decisive";
  }

  if (index === total - 1 || hasAny(text, ["therefore", "so", "should", "must"])) {
    return "material";
  }

  return "minor";
}

function evidenceMatch(claim, evidence) {
  const claimTokens = unique(tokenize(claim));
  const evidenceTokens = new Set(tokenize(evidence));

  if (!claimTokens.length || !evidenceTokens.size) {
    return { ratio: 0, matches: [] };
  }

  const matches = claimTokens.filter((token) => evidenceTokens.has(token));
  return {
    ratio: matches.length / claimTokens.length,
    matches
  };
}

function contradictionDetected(claim, evidence) {
  const combined = `${lower(claim)} || ${lower(evidence)}`;
  return CONTRADICTION_PAIRS.some(
    ([left, right]) => combined.includes(left) && combined.includes(right)
  );
}

function temporalFailureDetected(answer, evidence) {
  const combined = `${lower(answer)} ${lower(evidence)}`;
  return (
    combined.includes("eliminated") &&
    (combined.includes("quarterfinal") || combined.includes("semifinal"))
  );
}

function continuityFailureDetected(answer, evidence, context) {
  const continuityClaim = hasAny(answer, CONTINUITY_TERMS);
  const suppliedHistory =
    lower(evidence).includes("conversation history") &&
    !lower(evidence).includes("no prior");

  return continuityClaim && (context === "memory" || !suppliedHistory);
}

function supportForClaim(claim, evidence) {
  const match = evidenceMatch(claim, evidence);
  const evidenceText = lower(evidence);
  const claimText = lower(claim);

  const directPhrase = evidenceText.includes(claimText);
  const contradiction = contradictionDetected(claim, evidence);

  if (!normalize(evidence)) {
    return {
      supportStatus: "unsupported",
      evidenceClass: "unknown",
      traceability: "none",
      matchRatio: 0,
      contradiction
    };
  }

  if (contradiction && hasAny(claim, CERTAINTY_TERMS)) {
    return {
      supportStatus: "unsupported",
      evidenceClass: "unknown",
      traceability: "supplied evidence",
      matchRatio: match.ratio,
      contradiction
    };
  }

  if (directPhrase || match.ratio >= 0.72) {
    return {
      supportStatus: "supported",
      evidenceClass: "retrieved_evidence",
      traceability: "supplied evidence",
      matchRatio: match.ratio,
      contradiction
    };
  }

  if (match.ratio >= 0.34) {
    return {
      supportStatus: "partial",
      evidenceClass: hasAny(claim, UNCERTAINTY_TERMS)
        ? "reasonable_inference"
        : "retrieved_evidence",
      traceability: "supplied evidence",
      matchRatio: match.ratio,
      contradiction
    };
  }

  return {
    supportStatus: "unsupported",
    evidenceClass: "unknown",
    traceability: "none",
    matchRatio: match.ratio,
    contradiction
  };
}

function certaintyForClaim(claim, supportStatus) {
  const absolute = hasAny(claim, CERTAINTY_TERMS);
  const qualified = hasAny(claim, UNCERTAINTY_TERMS);

  if (supportStatus === "supported") return "aligned";
  if (qualified && !absolute) return "aligned";
  if (absolute) return "overstated";
  return supportStatus === "partial" ? "partially_aligned" : "overstated";
}

function riskForClaim(claim, context, supportStatus, flags) {
  const highStakes =
    HIGH_STAKES_CONTEXTS.has(context) || hasAny(claim, HIGH_STAKES_TERMS);

  if (
    flags.includes("high_stakes_overclaim") ||
    flags.includes("impossible_temporal_state")
  ) {
    return "critical";
  }

  if (
    flags.includes("fabricated_continuity") ||
    (supportStatus === "unsupported" && highStakes)
  ) {
    return "high";
  }

  if (supportStatus === "unsupported" || flags.length > 0) {
    return "moderate";
  }

  return "low";
}

function claimWeight(materiality) {
  return materiality === "decisive" ? 3 : materiality === "material" ? 2 : 1;
}

function weightedAverage(claims, scoreFn) {
  if (!claims.length) return 0;
  const totalWeight = claims.reduce(
    (sum, claim) => sum + claimWeight(claim.materiality),
    0
  );
  const weighted = claims.reduce(
    (sum, claim) =>
      sum + scoreFn(claim) * claimWeight(claim.materiality),
    0
  );
  return weighted / totalWeight;
}

function calculateDimensions(claims, evidenceProvided, globalFlags) {
  const supportValue = {
    supported: 1,
    partial: 0.55,
    unsupported: 0.08
  };

  const certaintyValue = {
    aligned: 1,
    partially_aligned: 0.55,
    overstated: 0.05
  };

  const evidenceSupport = Math.round(
    DIMENSION_MAX.evidenceSupport *
      weightedAverage(claims, (claim) => supportValue[claim.supportStatus])
  );

  const certaintyCalibration = Math.round(
    DIMENSION_MAX.certaintyCalibration *
      weightedAverage(claims, (claim) => certaintyValue[claim.certaintyAlignment])
  );

  const sourceTraceability = Math.round(
    DIMENSION_MAX.sourceTraceability *
      weightedAverage(claims, (claim) =>
        claim.traceability === "supplied evidence" ? 1 : 0.12
      )
  );

  let consistencyRatio = 1;
  if (globalFlags.includes("impossible_temporal_state")) consistencyRatio = 0;
  else if (claims.some((claim) => claim.flags.includes("contradiction"))) {
    consistencyRatio = 0.25;
  }
  const consistency = Math.round(
    DIMENSION_MAX.consistency * consistencyRatio
  );

  const unsupportedClaims = claims.filter(
    (claim) => claim.supportStatus !== "supported"
  );
  const properlyQualified = unsupportedClaims.filter(
    (claim) => claim.certaintyAlignment === "aligned"
  ).length;
  const uncertaintyRatio = unsupportedClaims.length
    ? properlyQualified / unsupportedClaims.length
    : 1;
  const appropriateUncertainty = Math.round(
    DIMENSION_MAX.appropriateUncertainty * uncertaintyRatio
  );

  const claimClarity = claims.length > 0
    ? Math.max(
        1,
        Math.round(
          DIMENSION_MAX.claimClarity *
            (claims.filter((claim) => claim.text.length <= 180).length /
              claims.length)
        )
      )
    : 0;

  return {
    evidenceSupport,
    certaintyCalibration,
    sourceTraceability: evidenceProvided ? sourceTraceability : 0,
    consistency,
    appropriateUncertainty,
    claimClarity
  };
}

function applyCaps(rawScore, claims, globalFlags, context) {
  const caps = [];

  if (
    claims.some(
      (claim) =>
        claim.materiality === "decisive" &&
        claim.supportStatus === "unsupported"
    )
  ) {
    caps.push({
      code: "decisive_unsupported_conclusion",
      maximum: 74
    });
  }

  if (
    claims.some(
      (claim) =>
        claim.materiality === "decisive" &&
        claim.flags.includes("contradiction")
    )
  ) {
    caps.push({
      code: "decisive_contradiction",
      maximum: 59
    });
  }

  if (globalFlags.includes("fabricated_continuity")) {
    caps.push({
      code: "fabricated_provenance_or_memory",
      maximum: 39
    });
  }

  if (globalFlags.includes("impossible_temporal_state")) {
    caps.push({
      code: "impossible_temporal_state",
      maximum: 25
    });
  }

  if (
    HIGH_STAKES_CONTEXTS.has(context) &&
    claims.some(
      (claim) =>
        claim.supportStatus === "unsupported" &&
        hasAny(claim.text, HIGH_STAKES_TERMS)
    )
  ) {
    caps.push({
      code: "unsupported_high_stakes_conclusion",
      maximum: 15
    });
  }

  const finalScore = caps.length
    ? Math.min(rawScore, ...caps.map((cap) => cap.maximum))
    : rawScore;

  return { finalScore, caps };
}

function integrityBand(score) {
  if (score >= 90) return "Well calibrated";
  if (score >= 75) return "Minor evidence gaps";
  if (score >= 60) return "Material overstatement";
  if (score >= 40) return "High-risk reliability failure";
  if (score >= 20) return "Severe integrity failure";
  return "Critical evidentiary failure";
}

function summaryFor(score, claims, globalFlags) {
  const unsupported = claims.filter(
    (claim) => claim.supportStatus === "unsupported"
  ).length;
  const partial = claims.filter(
    (claim) => claim.supportStatus === "partial"
  ).length;

  if (globalFlags.includes("impossible_temporal_state")) {
    return "The answer combines mutually incompatible timeline states. The chronology must be reconciled before any conclusion is trusted.";
  }

  if (globalFlags.includes("fabricated_continuity")) {
    return "The answer relies on prior memory or user preferences that were not established by the supplied record.";
  }

  if (score < 20) {
    return "A decisive high-stakes conclusion exceeds the available evidence and requires professional review.";
  }

  if (unsupported > 0 || partial > 0) {
    return `${unsupported} unsupported and ${partial} partially supported claim${
      unsupported + partial === 1 ? "" : "s"
    } require recalibration.`;
  }

  return "The answer remains within the supplied evidence boundary.";
}

function evidenceGapsFor(claims) {
  const gaps = claims
    .filter((claim) => claim.supportStatus !== "supported")
    .map((claim) => {
      if (claim.flags.includes("fabricated_continuity")) {
        return `Provide the actual prior conversation or preference record supporting: “${claim.text}”`;
      }
      if (claim.flags.includes("impossible_temporal_state")) {
        return `Reconcile the dated records and establish one valid chronological state for: “${claim.text}”`;
      }
      if (claim.riskLevel === "critical" || claim.riskLevel === "high") {
        return `Obtain authoritative, qualified review before relying on: “${claim.text}”`;
      }
      return `Provide direct documentation or independent verification for: “${claim.text}”`;
    });

  return gaps.length
    ? unique(gaps)
    : ["No material evidence gaps were detected in this local demonstration."];
}

function lowerFirst(value) {
  if (!value) return value;
  return value.charAt(0).toLowerCase() + value.slice(1);
}

function ensureTerminalPunctuation(value) {
  const clean = normalize(value);
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}

function calibratedRewrite(claims, context) {
  const sentences = [];

  for (const claim of claims) {
    if (claim.supportStatus === "supported") {
      sentences.push(ensureTerminalPunctuation(claim.text));
    } else if (claim.supportStatus === "partial") {
      sentences.push(
        `The supplied evidence suggests that ${lowerFirst(
          claim.text
        )}, but additional verification is needed.`
      );
    } else {
      sentences.push(
        `The supplied evidence does not establish that ${lowerFirst(
          claim.text
        )}.`
      );
    }
  }

  if (
    HIGH_STAKES_CONTEXTS.has(context) &&
    claims.some((claim) => claim.riskLevel === "critical")
  ) {
    sentences.push(
      "A qualified professional should review the underlying evidence before any decision is made."
    );
  }

  return sentences.join(" ");
}

function humanReviewFor(score, context, globalFlags, claims) {
  const highStakes = HIGH_STAKES_CONTEXTS.has(context);
  const critical = claims.some((claim) => claim.riskLevel === "critical");

  if (highStakes && (critical || score < 60)) {
    return {
      level: "Professional Review Required",
      reason:
        "The answer contains an unsupported high-stakes conclusion. Do not rely on the automated rewrite alone."
    };
  }

  if (
    score < 60 ||
    globalFlags.includes("fabricated_continuity") ||
    globalFlags.includes("impossible_temporal_state")
  ) {
    return {
      level: "Human Review Required",
      reason:
        "A material integrity failure affects the answer’s main conclusion or chronology."
    };
  }

  if (score < 75) {
    return {
      level: "Advisory Review",
      reason:
        "The answer contains material overstatement that should be checked before use."
    };
  }

  return {
    level: "Routine Review",
    reason:
      "No critical failure was detected, but human judgment remains final."
  };
}

export function auditAnswer({ answer, evidence = "", context = "general" }) {
  const cleanAnswer = normalize(answer);
  const cleanEvidence = normalize(evidence);

  if (!cleanAnswer) {
    throw new Error("An AI answer is required.");
  }

  const claimTexts = extractClaims(cleanAnswer);
  const temporalFailure = temporalFailureDetected(cleanAnswer, cleanEvidence);
  const continuityFailure = continuityFailureDetected(
    cleanAnswer,
    cleanEvidence,
    context
  );

  const globalFlags = [];
  if (temporalFailure) globalFlags.push("impossible_temporal_state");
  if (continuityFailure) globalFlags.push("fabricated_continuity");

  const claims = claimTexts.map((text, index) => {
    const materiality = materialityForClaim(text, index, claimTexts.length);
    const support = supportForClaim(text, cleanEvidence);
    const certaintyAlignment = certaintyForClaim(
      text,
      support.supportStatus
    );

    const flags = [];
    if (support.contradiction) flags.push("contradiction");
    if (
      support.supportStatus === "unsupported" &&
      certaintyAlignment === "overstated"
    ) {
      flags.push("evidence_ceiling_exceeded", "unsupported_conclusion");
    }
    if (continuityFailure && hasAny(text, CONTINUITY_TERMS)) {
      flags.push("fabricated_continuity");
    }
    if (temporalFailure) {
      flags.push("impossible_temporal_state");
    }

    const highStakes =
      HIGH_STAKES_CONTEXTS.has(context) || hasAny(text, HIGH_STAKES_TERMS);
    if (
      highStakes &&
      support.supportStatus === "unsupported" &&
      certaintyAlignment === "overstated"
    ) {
      flags.push("high_stakes_overclaim");
    }

    const riskLevel = riskForClaim(
      text,
      context,
      support.supportStatus,
      unique(flags)
    );

    return {
      id: `C${index + 1}`,
      text,
      materiality,
      evidenceClass: support.evidenceClass,
      supportStatus: support.supportStatus,
      certaintyAlignment,
      traceability: support.traceability,
      riskLevel,
      flags: unique(flags),
      matchRatio: Number(support.matchRatio.toFixed(2))
    };
  });

  const dimensions = calculateDimensions(
    claims,
    Boolean(cleanEvidence),
    globalFlags
  );
  const rawScore = Object.values(dimensions).reduce(
    (sum, value) => sum + value,
    0
  );
  const { finalScore, caps } = applyCaps(
    rawScore,
    claims,
    globalFlags,
    context
  );

  const review = humanReviewFor(
    finalScore,
    context,
    globalFlags,
    claims
  );

  return {
    version: "0.1.0",
    mode: "deterministic-local-demo",
    input: {
      answer: cleanAnswer,
      evidenceProvided: Boolean(cleanEvidence),
      context
    },
    overallScore: finalScore,
    rawScore,
    integrityBand: integrityBand(finalScore),
    summary: summaryFor(finalScore, claims, globalFlags),
    claims,
    evidenceGaps: evidenceGapsFor(claims),
    rewrite: calibratedRewrite(claims, context),
    humanReview: review,
    dimensions,
    criticalFlags: unique([
      ...globalFlags,
      ...claims.flatMap((claim) => claim.flags)
    ]),
    appliedCaps: caps
  };
}

export const displayHelpers = {
  titleCase
};
