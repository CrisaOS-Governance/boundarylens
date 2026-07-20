function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function renderEvidenceGaps(gaps) {
  return gaps
    .filter((gap) => String(gap).trim())
    .map((gap) => `<li>${escapeHtml(gap)}</li>`)
    .join("");
}
