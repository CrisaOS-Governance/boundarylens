# BoundaryLens Audit Pipeline v0.1

```text
USER INPUT
    ↓
PRESERVE ORIGINAL TEXT
    ↓
EXTRACT INDIVIDUAL CLAIMS
    ↓
CLASSIFY EVIDENCE CEILING
    ↓
RUN INTEGRITY DETECTORS
    ↓
CREATE STRUCTURED CLAIM RECORDS
    ↓
CALCULATE SCORE + APPLY CAPS
    ↓
GENERATE CALIBRATED REWRITE
    ↓
DISPLAY BOUNDARYLENS REPORT
```

## Runtime stages

1. Preserve the answer exactly as submitted.
2. Separate mixed-quality statements into auditable claims.
3. Compare each claim with supplied evidence.
4. detect overstatement, contradiction, temporal failure, false continuity, and
   unsupported high-stakes conclusions.
5. Calculate arithmetic in application code.
6. Apply critical-failure score caps.
7. Generate a rewrite that adds no new facts.
8. Escalate to human or professional review when required.
