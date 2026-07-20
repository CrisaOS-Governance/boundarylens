# Model Integration Boundary

The current prototype performs local deterministic analysis.

The next build stage should add a server-side endpoint that:

1. receives `answer`, `evidence`, and `context`;
2. requests structured claim analysis from the selected model;
3. validates the returned JSON against the audit-result contract;
4. calculates all arithmetic and score caps in trusted application code;
5. requests a calibrated rewrite;
6. validates that the rewrite adds no unsupported claims.

Never place an API key in browser code or commit it to the repository.
