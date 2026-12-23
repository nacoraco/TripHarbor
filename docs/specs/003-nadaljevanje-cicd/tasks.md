# Naloge 003 – Nadaljevanje CI/CD

## Priprava

- [x] Preberi navodila naloge, `AGENTS.md`, `docs/05-uporabniske-zgodbe.md`,
      `docs/03-podatkovni-model.md` in `docs/04-arhitektura-in-tehnoloski-sklad.md`.
- [x] Pripravi `spec.md`, `plan.md` in `tasks.md`.
- [x] Naloži skill `write-adr` in zapiši ADR 0018, 0019, 0020.

## E2E testi

- [x] Dodaj `@playwright/test` v `frontend/` prek `npm install -D`.
- [x] Ustvari `frontend/playwright.config.ts` in `frontend/e2e/trip-harbor.spec.ts`.
- [x] Ustvari `backend/scripts/seed-e2e.ts` in npm skript `e2e:seed`.
- [x] Dodaj job `e2e` v `.github/workflows/ci-cd.yml` z PostgreSQL servisom,
      migracijami, seedom, buildom, Chromiumom in artefaktom videov.
- [x] Dodaj komentar na PR z rezultati in povezavo do videov ob neuspehu.
- [x] Preveri vse 5 testov lokalno (proti Docker PostgreSQL).
- [x] Preveri delovanje videoposnetka ob namerno neuspešnem testu (lokalni zagon
      je ob napaki ustvaril `test-results/**/video.webm`).

## MegaLinter

- [x] Ustvari `.mega-linter.yml` z `ENABLE_LINTERS` in `VALIDATE_ALL_CODEBASE: false`.
- [x] Ustvari `eslint.config.mjs` s pravili za napake, vzdržljivost in kompleksnost.
- [x] Ustvari `.jscpd.json` s pragom in izločenimi mapami.
- [x] Ustvari `.github/linters/semgrep/agent-shortcuts.yml` s tremi preverjanji.
- [x] Ustvari `.github/workflows/mega-linter.yml` za PR v `main` z artefakti in komentarjem.
- [x] Zaženi MegaLinter komponente lokalno (ESLint 10, jscpd 5, Semgrep, Trivy) in
      odpravi najdbe (pinane GitHub Actions, ne-root Dockerfile, posodobljene
      ranljive odvisnosti).
- [x] Preveri, da MegaLinter na PR objavi komentar in da job pade ob napaki
      (GitHub Comment Reporter je objavil komentar; MegaLinter action ob napaki
      vrne ne-ničelni izhod).

## Snyk Agent Scan

- [x] Ustvari `.github/workflows/agent-scan.yml` s `paths` filtrom in
      eksplicitnimi potmi.
- [x] Poskrbi, da se MCP strežniki ne zaženejo samodejno
      (brez `--dangerously-run-mcp-servers`).
- [x] Uporabi `secrets.SNYK_TOKEN` in objavi rezultat kot komentar k PR
      (tudi ob napaki).
- [x] Preveri workflow na PR spremembi (dodan SKILL.md) – `SNYK_TOKEN` je
      shranjen kot GitHub Secret; ob dnevni omejitvi brezplačnega Snyk API-ja
      workflow izpiše opozorilo in uspešen lokalni `inspect` povzetek.

## Skladnost s specifikacijami in ADR

- [x] Ustvari `.opencode/skills/spec-compliance/SKILL.md`.
- [x] Preizkusi skill na PR #5 in shrani poročilo v
      `docs/specs/003-nadaljevanje-cicd/compliance-review-pr-5.md`.
- [x] Dodaj povzetek kot komentar k PR.

## Cevovod in zaščita

- [x] Posodobi `.github/workflows/ci-cd.yml`: E2E job, pogoj za Docker/GHCR
      glede na `DEPLOY_ENABLED`, minimalne pravice, pinane akcije.
- [x] Nastavi `DEPLOY_ENABLED=false` v GitHub spremenljivkah.
- [x] Znova omogoči workflow `CI/CD`.
- [x] Nastavi branch protection za `main` z obveznimi check-i (`lint`, `build`,
      `test`, `e2e`, `MegaLinter`).
- [x] Posodobi `README.md`, `AGENTS.md` in `docs/adr/README.md`.
- [x] Posodobi `docs/specs/003-nadaljevanje-cicd/tasks.md`.

## Preverjanje in oddaja

- [x] `cd backend && npm run lint && npm test && npm run build && npm run typecheck`
- [x] `cd frontend && npm run lint && npm test && npm run build`
- [x] `cd mcp-server && npm run lint && npm test`
- [x] Preveri MegaLinter rezultate (lokalno + PR).
- [x] Preveri E2E rezultate (lokalno + PR).
- [x] Preveri Snyk Agent Scan komentar na PR.
- [x] Commit, push in odpri PR z opisom orodja, modela, ročnih posegov in uporabljenih skillov.
- [x] Počakaj na zelene obvezne check-e in ročno preglej komentarje.
