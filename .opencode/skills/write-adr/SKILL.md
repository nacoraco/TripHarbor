---
name: Write ADR
description: Use when a change introduces an architectural decision, a new dependency, a data-model trade-off or another choice that future agents must understand.
---

# Write an ADR

## When to use

Use an ADR for decisions that are expensive to reverse or that future
contributors must know about, for example:

- a new external service, queue, cache or MCP server,
- a data-model or migration strategy,
- authentication/authorization boundaries,
- a new testing or deployment approach.

Do not write an ADR for routine bug fixes or styling.

## Process

1. Read `docs/adr/README.md` and the newest ADR to get the next number.
2. Copy `docs/adr/adr-template.md` to
   `docs/adr/<NNNN>-<kebab-case-title>.md`.
3. Fill in: status, date, context/problem, considered options, decision and
   rationale, positive/negative consequences, links.
4. Add the ADR to the list in `docs/adr/README.md`.
5. Link it from the active spec/plan and from the PR description.
6. If it supersedes an ADR, say so explicitly in both files.

## Rules

- One decision per ADR; keep it short and concrete.
- Record the reason, not only the result.
- Date format is `YYYY-MM-DD`.
- Use Slovenian, matching the rest of `docs/`.
- Never rewrite an accepted ADR; add a new one that supersedes it.
