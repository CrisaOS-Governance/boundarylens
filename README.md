# BoundaryLens

**Evidence-integrity auditing for AI-generated answers**

> **Certainty shall never exceed supporting evidence.**

BoundaryLens separates an AI answer into claims, compares those claims with the
evidence supplied by the user, identifies integrity failures, calculates a
reproducible score, and produces an evidence-calibrated rewrite.

This repository contains **BoundaryLens v0.3**, prepared for OpenAI Build Week
2026 by **Crisa Giamundo / CrisaOS Governance**.

## Demo

[Watch the 2:49 BoundaryLens demonstration on YouTube](https://youtu.be/0NWkfFUGGEw)

The demonstration shows a live audit in which one supported observation is
expanded into two unsupported conclusions. BoundaryLens separates the claims,
identifies the missing evidence, applies the evidence ceiling, assigns an
integrity score of 36/100, requires human review, and generates a calibrated
rewrite.

## What BoundaryLens does

- Accepts an AI answer and supporting evidence
- Separates the answer into auditable claims
- Estimates the evidence support for each claim
- Detects certainty overstatement and unsupported conclusions
- Flags false continuity, contradictions, and temporal-integrity concerns
- Escalates high-stakes findings for human review
- Applies deterministic score arithmetic and critical-failure caps
- Generates an evidence-calibrated rewrite
- Supports both a live GPT-5.6 analysis path and a deterministic local fallback
- Includes built-in synthetic test cases for repeatable demonstrations

## System boundary

BoundaryLens is an **evidence-governance prototype**, not a truth oracle. It
evaluates whether conclusions stay within the evidence presented to it. It does
not independently retrieve or verify outside sources. Human judgment remains
final.

In live mode, GPT-5.6 performs structured language analysis and rewrite
validation through the OpenAI Responses API. Application code—not the
model—owns the scoring arithmetic, safety rules, and critical-failure caps.
Requests use `store: false`, and the browser never receives the API key.

If live model access is unavailable, the application retains a deterministic
local fallback for demonstration and testing.

## Run locally

### Requirements

- Node.js 20 or later
- An OpenAI API key for live mode

### Install and configure

```bash
npm install
npm run setup
npm start
```

Then open:

```text
http://localhost:8000
```

The setup script securely prompts for the API key, checks the models available
to the selected API project, configures a GPT-5.6 model, writes the local
`.env` file with owner-only permissions, and runs a synthetic live audit.

### Run the test suite

```bash
npm test
```

The verified v0.3 test run passes five synthetic BoundaryLens cases and the
structured-model integration test with exit code 0.

### Run the live smoke test

```bash
npm run verify:live
```

## Codex and GPT-5.6

BoundaryLens uses Codex and GPT-5.6 in distinct, complementary roles:

- **Codex engineering contribution:** inspected the repository, diagnosed the
  stray list marker above the Human Review card, hardened the evidence-gap
  renderer so blank entries are filtered, added a focused regression test, and
  ran the complete test suite.
- **GPT-5.6 runtime contribution:** performs the live structured evidence
  analysis and validates the calibrated rewrite.
- **BoundaryLens application code:** controls the scoring arithmetic,
  critical-failure caps, safety rules, and final report rendering.
- **Crisa Giamundo:** created the governance concept, evidence rules, product
  direction, interface decisions, test narrative, and human validation.

## MEGCO lineage

BoundaryLens is a focused operational descendant of Crisa Giamundo's **MEGCO
(Moral-Ethical Governance & Cybersecurity Oversight) Framework**.

MEGCO emerged from a Crisa–Claude analytical collaboration examining the gap
between what an advanced AI system reports about its safeguards and what its
observed capabilities may permit. Later work with GPT-5.2 and GPT-5.4 helped
develop and present the framework. BoundaryLens turns one MEGCO principle into
an executable workflow:

> **Governance is the discipline of closing the gap between what a system
> reports and what it can actually do.**

This lineage describes collaboration with AI models; it does not claim a formal
institutional partnership with Anthropic or OpenAI.

## Repository map

```text
boundarylens/
├── api/             # Server-side API examples and notes
├── assets/          # Interface styles and assets
├── contracts/       # Structured audit-result contract
├── docs/            # MVP, pipeline, and scoring documentation
├── examples/        # Synthetic examples
├── scripts/         # Secure setup and live verification
├── src/             # Audit, scoring, rendering, and UI logic
├── tests/           # Deterministic and model-integration tests
├── index.html       # Browser interface
├── server.mjs       # Local application server
├── package.json     # Commands and dependencies
└── LICENSE          # MIT License
```

## Security

Never commit or upload any of the following:

- `.env` or `.env.*`
- OpenAI API keys or key text files
- `node_modules/`
- private exports, logs, or personal records

The public repository should contain source code and documentation only. If an
API key is ever exposed, revoke it immediately and create a replacement.

## Product owner

**Crisa Giamundo**  
**CrisaOS Governance**

> Evidence first. Human judgment remains final.

## License

MIT
