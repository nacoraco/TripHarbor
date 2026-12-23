---
name: Spec Compliance Review

description: >-
  Review merged or open pull request changes against TripHarbor
  specifications, user stories and ADRs. Use when asked to check whether a
  change matches the documented requirements, or after a pull request is
  merged to main.
---

# Spec Compliance Review

Use this skill to compare the changes from one pull request with the
TripHarbor specifications and architectural decision records (ADRs). The goal is
a short, evidence-based compliance review, not a general code review.

## 1. Collect the pull request changes

1. Identify the pull request number. For merged PRs, use the merge commit or
   `gh pr view <number> --repo nacoraco/TripHarbor`.
2. Read the title, description, linked issues and changed file list:
   ```bash
   gh pr view <number> --repo nacoraco/TripHarbor --json title,body,files,mergeCommit,baseRefName,headRefName
   ```
3. Inspect the actual diff:
   ```bash
   gh pr diff <number> --repo nacoraco/TripHarbor
   ```
   For a merged PR also inspect the merge commit if the diff is large:
   `git show --stat <mergeCommit>`.
4. Identify which user story or feature the PR implements or changes (for
   example US-11 favorites, US-14 expenses, MCP server, CI/CD).

## 2. Find the relevant documentation

Read only the documents related to the touched area, plus the general indexes:

- `docs/05-uporabniske-zgodbe.md` – user story and acceptance criteria.
- `docs/specs/<NNN>-<name>/spec.md`, `plan.md`, `tasks.md` – specific
  specification and plan for the feature.
- `docs/03-podatkovni-model.md` – data model constraints.
- `docs/04-arhitektura-in-tehnoloski-sklad.md` – architecture and stack rules.
- `docs/adr/*.md` and `docs/adr/README.md` – architectural decisions that apply
  to the change (data model, API, auth, UI, CI/CD, agent configuration).

If the changed files implement a feature that has no spec/ADR, record that as
an explicit gap rather than guessing requirements.

## 3. Compare changes with requirements

For each meaningful change in the PR diff, check:

1. Does the implementation satisfy the acceptance criteria of the related user
   story/spec?
2. Does it respect the related ADRs (for example separate tables for favorites
   and expenses, JWT/bcrypt middleware, Zod validation, REST JSON response
   shapes, Decimal money handling, local stdio MCP without credentials in git)?
3. Are there tests that verify the required behavior, including edge cases
   and authorization? Do not require tests for pure documentation changes.
4. Are there changes that are out of scope of the spec or contradict a
   documented decision?
5. Are there missing or ambiguous documents that prevent a decision?

## 4. Output format

Write a concise summary in Slovenian or English (match the PR/request language):

```markdown
## Povzetek
One short paragraph: overall compliance and the main risk.

## Skladnost
- ✅ / ⚠️ / ❌ <area> – short explanation.

## Odstopanja
For each deviation:
- **Mesto v kodi:** `path/file.ts:line`
- **Zahteva / ADR:** `docs/...` (quote the relevant criterion/decision)
- **Predlagani popravek:** concrete change needed.

If there are no deviations, state that no deviations were found.

## Ni mogoče presoditi
- **Mesto v kodi:** `path/file.ts:line` (if applicable)
- **Manjkajoča / nejasna dokumentacija:** what is missing
- **Kaj potrebujemo:** what clarification or document would allow a decision.
```

Rules:

- Every deviation must include a code location (file and line if possible), the
  requirement/ADR reference, and a proposed fix.
- If the documentation is missing or too vague to decide, say so explicitly
  under »Ni mogoče presoditi« instead of inventing a requirement.
- Keep the summary short; do not paste the whole diff.
- If GitHub Agentic Workflows with issue creation are available, create one
  issue containing the summary and deviations. Otherwise, post the summary as
  a pull request comment or save it next to the review request.
