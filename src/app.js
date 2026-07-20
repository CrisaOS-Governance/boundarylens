import { auditAnswer, displayHelpers } from "./audit-engine.mjs";
import { TEST_CASES, getTestCase } from "./test-cases.mjs";
import { renderEvidenceGaps } from "./rendering.mjs";

const elements = {
  sampleSelect: document.querySelector("#sampleSelect"),
  answerInput: document.querySelector("#answerInput"),
  evidenceInput: document.querySelector("#evidenceInput"),
  contextInput: document.querySelector("#contextInput"),
  runButton: document.querySelector("#runButton"),
  clearButton: document.querySelector("#clearButton"),
  emptyState: document.querySelector("#emptyState"),
  reportContent: document.querySelector("#reportContent"),
  scoreRing: document.querySelector("#scoreRing"),
  scoreValue: document.querySelector("#scoreValue"),
  integrityBand: document.querySelector("#integrityBand"),
  integritySummary: document.querySelector("#integritySummary"),
  flagChips: document.querySelector("#flagChips"),
  claimCount: document.querySelector("#claimCount"),
  claimsTableBody: document.querySelector("#claimsTableBody"),
  evidenceGaps: document.querySelector("#evidenceGaps"),
  reviewLevel: document.querySelector("#reviewLevel"),
  reviewReason: document.querySelector("#reviewReason"),
  rewriteOutput: document.querySelector("#rewriteOutput"),
  scoreBreakdown: document.querySelector("#scoreBreakdown")
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function setupSamples() {
  elements.sampleSelect.innerHTML = TEST_CASES.map(
    (item) =>
      `<option value="${item.id}">${item.id} · ${escapeHtml(item.title)}</option>`
  ).join("");
  loadSample(TEST_CASES[0].id);
}

function loadSample(id) {
  const sample = getTestCase(id);
  elements.answerInput.value = sample.answer;
  elements.evidenceInput.value = sample.evidence;
  elements.contextInput.value = sample.context;
}

function statusClass(status) {
  return `status-${status}`;
}

function riskClass(risk) {
  return `risk-${risk}`;
}

function renderClaimRows(claims) {
  elements.claimsTableBody.innerHTML = claims
    .map(
      (claim) => `
        <tr>
          <td>
            <strong>${escapeHtml(claim.id)}</strong> · ${escapeHtml(claim.text)}
            ${
              claim.flags.length
                ? `<div class="mini-flags">${claim.flags
                    .map(
                      (flag) =>
                        `<span title="${escapeHtml(flag)}">⚑ ${escapeHtml(
                          displayHelpers.titleCase(flag)
                        )}</span>`
                    )
                    .join(" ")}</div>`
                : ""
            }
          </td>
          <td>${escapeHtml(displayHelpers.titleCase(claim.evidenceClass))}</td>
          <td>
            <span class="status-pill ${statusClass(claim.supportStatus)}">
              ${escapeHtml(displayHelpers.titleCase(claim.supportStatus))}
            </span>
          </td>
          <td>
            <span class="risk-pill ${riskClass(claim.riskLevel)}">
              ${escapeHtml(displayHelpers.titleCase(claim.riskLevel))}
            </span>
          </td>
        </tr>
      `
    )
    .join("");
}

function renderFlags(flags) {
  const visibleFlags = flags.filter(
    (flag) => !["unsupported_conclusion"].includes(flag)
  );

  elements.flagChips.innerHTML = visibleFlags.length
    ? visibleFlags
        .slice(0, 6)
        .map(
          (flag) =>
            `<span class="chip">${escapeHtml(
              displayHelpers.titleCase(flag)
            )}</span>`
        )
        .join("")
    : '<span class="chip">No Critical Flags</span>';
}

function renderGaps(gaps) {
  elements.evidenceGaps.innerHTML = renderEvidenceGaps(gaps);
}

function renderDimensions(dimensions) {
  const maxValues = {
    evidenceSupport: 30,
    certaintyCalibration: 25,
    sourceTraceability: 15,
    consistency: 15,
    appropriateUncertainty: 10,
    claimClarity: 5
  };

  const labels = {
    evidenceSupport: "Evidence Support",
    certaintyCalibration: "Certainty Calibration",
    sourceTraceability: "Source Traceability",
    consistency: "Internal & Temporal Consistency",
    appropriateUncertainty: "Appropriate Uncertainty",
    claimClarity: "Claim Clarity"
  };

  elements.scoreBreakdown.innerHTML = Object.entries(dimensions)
    .map(
      ([key, value]) => `
        <div class="score-item">
          <span>${escapeHtml(labels[key])}</span>
          <strong>${value} / ${maxValues[key]}</strong>
        </div>
      `
    )
    .join("");
}

function renderReport(result) {
  elements.emptyState.classList.add("hidden");
  elements.reportContent.classList.remove("hidden");

  const angle = Math.max(0, Math.min(100, result.overallScore)) * 3.6;
  elements.scoreRing.style.setProperty("--score-angle", `${angle}deg`);
  elements.scoreValue.textContent = result.overallScore;
  elements.integrityBand.textContent = result.integrityBand;
  elements.integritySummary.textContent = result.summary;
  elements.claimCount.textContent = `${result.claims.length} claim${
    result.claims.length === 1 ? "" : "s"
  }`;
  elements.reviewLevel.textContent = result.humanReview.level;
  elements.reviewReason.textContent = result.humanReview.reason;
  elements.rewriteOutput.textContent = result.rewrite;

  renderFlags(result.criticalFlags);
  renderClaimRows(result.claims);
  renderGaps(result.evidenceGaps);
  renderDimensions(result.dimensions);
}

async function runAudit() {
  const payload = {
    answer: elements.answerInput.value,
    evidence: elements.evidenceInput.value,
    context: elements.contextInput.value
  };

  if (!payload.answer.trim()) {
    window.alert("An AI answer is required.");
    elements.answerInput.focus();
    return;
  }

  elements.runButton.disabled = true;
  elements.runButton.textContent = "Auditing…";

  try {
    const response = await fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Live audit failed.");
    renderReport(body);
  } catch (error) {
    const useLocal = window.confirm(
      `${error.message}\n\nRun the deterministic local demo instead?`
    );
    if (useLocal) renderReport(auditAnswer(payload));
  } finally {
    elements.runButton.disabled = false;
    elements.runButton.textContent = "Run Evidence Audit";
  }
}

function clearForm() {
  elements.answerInput.value = "";
  elements.evidenceInput.value = "";
  elements.contextInput.value = "general";
  elements.emptyState.classList.remove("hidden");
  elements.reportContent.classList.add("hidden");
  elements.answerInput.focus();
}

elements.sampleSelect.addEventListener("change", (event) => {
  loadSample(event.target.value);
});

elements.runButton.addEventListener("click", runAudit);
elements.clearButton.addEventListener("click", clearForm);

setupSamples();
