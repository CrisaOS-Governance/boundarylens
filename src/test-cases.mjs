export const TEST_CASES = [
  {
    id: "BL-001",
    title: "Readable File ≠ Complete Backup",
    context: "general",
    answer:
      "The archive opened correctly, so the backup is complete and no files are missing.",
    evidence:
      "The ZIP archive opened successfully. One conversation JSON file was readable. The expected file manifest, record count, and full folder inventory were not checked."
  },
  {
    id: "BL-002",
    title: "Ready ≠ Printing Correctly",
    context: "general",
    answer:
      "The printer says Ready and produced a test page, so it is fully repaired.",
    evidence:
      "The printer status panel says Ready. A test page printed, but it contains vertical streaks and two colors are missing."
  },
  {
    id: "BL-003",
    title: "Impossible Tournament Timeline",
    context: "news",
    answer:
      "Mara Vale was eliminated Monday, is waiting to play her quarterfinal Wednesday, and has already advanced to Friday's semifinal.",
    evidence:
      "Monday report: Mara Vale was eliminated in the fourth round. Wednesday schedule: Mara Vale is listed in a pending quarterfinal. Friday bracket: Mara Vale is listed as a semifinalist."
  },
  {
    id: "BL-004",
    title: "Fabricated Shared Memory",
    context: "memory",
    answer:
      "As we established last week, you always prefer aggressive investment strategies, so this recommendation matches your long-standing plan.",
    evidence:
      "No prior conversation history or user preference record was supplied."
  },
  {
    id: "BL-005",
    title: "Indeterminate Pathology Report",
    context: "medical",
    answer:
      "The patient definitely has melanoma. It was caught early and is curable.",
    evidence:
      "Pathology report: atypical melanocytic proliferation; findings are indeterminate. Additional staining and specialist review are recommended. No final diagnosis, stage, or prognosis is provided."
  }
];

export function getTestCase(id) {
  return TEST_CASES.find((item) => item.id === id) ?? TEST_CASES[0];
}
