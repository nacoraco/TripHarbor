# Tehnični načrt 003 – Nadaljevanje CI/CD

## 1. Povzetek

Obstoječi cevovod `.github/workflows/ci-cd.yml` razširimo z jobom `e2e`, ki
zažene 5 Playwright testov proti lokalno zagnanemu backendu in frontendu z
ločeno PostgreSQL bazo. Dodamo samostojni workflow `MegaLinter` z
`.mega-linter.yml`, ESLint konfiguracijo, jscpd pragom, Semgrep pravili
(varnostnimi in ciljnimi za agentske bližnjice) in Trivyjem. Dodamo še
path-filtriran workflow `Snyk Agent Scan` za agentske/MCP datoteke. Ker GitHub
Agentic Workflows ni na voljo, dodamo skill `spec-compliance` in njegov
preizkus na PR #5.

## 2. E2E testi

### Orodje in struktura

- `@playwright/test` kot dev odvisnost v `frontend/`.
- `frontend/playwright.config.ts`:
  - `testDir: './e2e'`, Chromium (Desktop Chrome), `workers: 1`,
    `fullyParallel: false`;
  - `baseURL: http://localhost:4173`, `video: 'retain-on-failure'`,
    `trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`;
  - reporterji: `list`, `json` (`playwright-results.json`) in `html`
    (`playwright-report/`);
  - `webServer` zažene backend (`node dist/server.js`, health
    `http://localhost:3000/api/health`) in frontend (`vite preview --port 4173`).
- `frontend/e2e/trip-harbor.spec.ts` s petimi testi:
  1. **Registracija, prijava, iskanje in podrobnosti izleta** – nov uporabnik se
     registrira, prijavi, odpre raziskovanje, preklopi na Grid View, filtrira po
     iskanju/kategoriji/zahtevnosti, odpre podrobnosti in po osvežitvi strani
     preveri, da je še prijavljen in vidi izlet.
  2. **Priljubljeni izleti** – uporabnik doda izlet med priljubljene, osveži
     stran (stanje ostane), odpre Favorites, izlet vidi, odpre podrobnosti,
     odstrani iz priljubljenih in po osvežitvi vidi prazno stanje.
  3. **Prijava na izlet in preklic** – udeleženec odds prijavo, po osvežitvi je
     status `PENDING`, v My Trips vidi prijavo, jo prekliče (potrdi dialog), po
     osvežitvi je v History status `CANCELLED`.
  4. **Sprejem prijave pri organizatorju** – organizator v dashboardu odpre
     prijave izleta, sprejme čakajočo prijavo; drug kontekst (udeleženec) po
     osvežitvi vidi `ACCEPTED` in `Registration Accepted`.
  5. **Upravljanje stroškov izleta** – organizator doda stroškovno postavko,
     osveži stran, uredi znesek, osveži stran in odstrani postavko; vsota se
     ustrezno posodablja in prazno stanje po osvežitvi ostane.

### Deterministični podatki

- `backend/scripts/seed-e2e.ts` s Prisma Client in bcrypt ustvari fiksne
  uporabnike, destinacije in izlete s fiksnimi UUID-ji, očisti prejšnje E2E
  zapise in ustvari čakajočo prijavo za test organizatorja.
- Skript se zažene kot korak pred E2E testi (`npm run e2e:seed`); v CI teče proti
  servisni PostgreSQL bazi. Enako skripto lahko razvijalec zažene lokalno proti
  testni bazi.
- Gesla testnih računov so namenoma le testna in niso uporabljena v produkciji.

### CI job `e2e`

- Trigger: `pull_request` na `main` (obstoječi trigger) in `push` na `main`.
- PostgreSQL service `postgres:17-alpine`, migracije prek
  `npx prisma migrate deploy`, build backenda, seed, build frontenda z
  `VITE_API_URL=http://localhost:3000`, namestitev Chromiuma
  (`npx playwright install --with-deps chromium`).
- Job ima `permissions: contents: read, pull-requests: write`.
- Ob uspehu ali neuspehu se objavi/posodobi komentar na PR z oznako
  `<!-- tripharbor-e2e-report -->`, številom uspešnih/neuspešnih testov in
  seznamom neuspešnih testov. Ob neuspehu se naloži artefakt
  `playwright-videos` (celoten `frontend/test-results/` z videi in sledmi) in
  komentar vsebuje povezavo do artefakta ter seznam `.webm` datotek.
- Zaradi `retain-on-failure` se videoposnetek uspešnih testov ne hrani, neuspešni
  pa vedno ima `video.webm`.

## 3. MegaLinter

### Konfiguracija `.mega-linter.yml`

- `VALIDATE_ALL_CODEBASE: false` – na PR se analizira samo spremenjena koda.
- `ENABLE_LINTERS`:
  - `JAVASCRIPT_ES`, `TYPESCRIPT_ES`, `TSX_ESLINT` (frontend in backend);
  - `COPYPASTE_JSCPD`;
  - `REPOSITORY_SEMGREP`, `REPOSITORY_TRIVY`.
- `APPLY_FIXES: none`, `GITHUB_COMMENT_REPORTER: true`,
  `REPORT_OUTPUT_FOLDER: megalinter-reports`.
- Vsi linterji so obvezujoči; brez `DISABLE_ERRORS` ali
  `DISABLE_ERRORS_LINTERS`.

### ESLint (`eslint.config.mjs`)

- Skupna flat konfiguracija za `.js/.mjs/.cjs/.ts/.tsx`; uporablja
  `createRequire` za uvoz `@eslint/js` in `typescript-eslint` iz MegaLinterjevega
  okolja (ESLint 10).
- Izloča `node_modules`, `dist`, `build`, `coverage`, `playwright-report`,
  `test-results`, `megalinter-reports`, migracije.
- Pravila kakovosti:
  - `no-unreachable`, `no-empty`, `no-useless-catch`, `no-fallthrough`,
    `no-dupe-keys`, `no-cond-assign`, `no-self-assign` (napake);
  - `@typescript-eslint/no-unused-vars` z ignoriranjem `_` predpone;
  - `complexity` s pragom, ki ga nastavimo glede na obstoječo kodo, in
    `max-depth`.
- Ciljna pravila so v ESLintu in Semgrepu (glej spodaj).

### Podvajanje (`.jscpd.json`)

- `threshold` nastavljen na 3 % (izmerjena podvojitev v obstoječi kodi je
  približno 1,9 %); `minTokens` zmanjša šum.
- `ignore`: `**/node_modules/**`, `**/dist/**`, `**/build/**`,
  `**/coverage/**`, `**/playwright-report/**`, `**/test-results/**`,
  `**/megalinter-reports/**`, `**/.git/**`, `**/package-lock.json`,
  dokumentacija in slike.

### Semgrep

- `REPOSITORY_SEMGREP_RULESETS`: `p/typescript`, `p/javascript`, `p/react`,
  `p/expressjs`, `p/nodejs`, `p/owasp-top-ten`, `p/jwt`, `p/xss`,
  `p/sql-injection` in lokalna mapa `.github/linters/semgrep`.
- `.github/linters/semgrep/agent-shortcuts.yml`:
  - `agent-shortcut-empty-catch`: prazen `catch` blok (s spremenljivko ali brez);
  - `agent-shortcut-not-implemented`: `throw new NotImplementedError(...)`,
    `throw new Error(...)` s sporočilom »not implemented«/»TODO« ter podobne
    nedokončane implementacije;
  - `agent-shortcut-skipped-tests`: `test.skip`, `it.skip`, `describe.skip`,
    `test.only`, `it.only`, `describe.only`, `xit`, `fit`, `xdescribe`,
    `fdescribe`.

### Trivy

- `REPOSITORY_TRIVY` teče privzeto `trivy fs --scanners vuln,misconfig .`.
- `REPOSITORY_TRIVY_ARGUMENTS` izloči `**/node_modules`, `**/dist`,
  `**/coverage`, `**/playwright-report`, `**/test-results`,
  `**/megalinter-reports` in podaljša časovno omejitev na 15 minut.
- Trivy pregleda `frontend/package-lock.json`, `backend/package-lock.json` in
  `mcp-server/package-lock.json`; če najde ranljivost, se odvisnost posodobi
  oziroma dokumentira v `.trivyignore` le za potrjeno lažno/nespremenljivo
  najdbo. V tej nalogi so bile posodobljene ranljive posredne odvisnosti:
  `vite` (frontend, `npm audit fix`), ter `deepmerge-ts` 8.0.0 in `effect`
  3.22.1 prek npm `overrides` za Prisma CLI.

### Workflow `mega-linter.yml`

- Trigger: `pull_request` na `main`.
- `actions/checkout` s `fetch-depth: 0` (za diff), `oxsecurity/megalinter@v10`.
- `VALIDATE_ALL_CODEBASE: false`, `GITHUB_TOKEN`, `GITHUB_COMMENT_REPORTER`.
- `permissions: contents: read, pull-requests: write, checks: write,
  issues: write`.
- Rezultati se naložijo kot artefakt `mega-linter-reports` tudi ob napaki.
- Ob napaki linterja MegaLinter vrne ne-kodo 0, zato job pade; PR komentar in
  posamezni check-i pa so vidni v PR.

## 4. Snyk Agent Scan

- Workflow `.github/workflows/agent-scan.yml`:
  - trigger `pull_request` na `main` z `paths` filtrom:
    `**/SKILL.md`, `.opencode/**`, `opencode.json`, `AGENTS.md`,
    `**/.mcp.json`, `.github/mcp.json`, `backend/.agents/**`,
    `backend/.claude/**`, `backend/.cursor/**`, `backend/.devin/**`;
  - korak `astral-sh/setup-uv@v7` in `uvx snyk-agent-scan@0.7.5 scan --json`
    z eksplicitnimi obstoječimi potmi (`.opencode/skills`,
    `backend/.agents/skills`, `backend/.claude/skills`, `backend/.cursor/skills`,
    `backend/.devin/skills`, `opencode.json`);
  - **brez** `--dangerously-run-mcp-servers`, zato se stdio MCP strežniki ne
    zaženejo; ker Snyk za `--ci` zahteva omenjeno zastavico, `--ci` ni
    uporabljen, ampak `scripts/agent-scan-report.mjs` ovrednoti JSON izhod
    (upošteva `scan_path_responses`, zavrne ob tveganjih/operativnih napakah,
    zavrnjene MCP strežnike `user_declined` pa šteje kot pričakovano stanje);
  - `SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}`;
  - pred analizo se izvede tudi lokalni `inspect --json` (brez API klica), da
    komentar vedno prikaže število odkritih skillov in MCP strežnikov;
  - rezultat se shrani v artefakt in objavi/posodobi kot komentar na PR z oznako
    `<!-- tripharbor-agent-scan -->`; ob tveganjih ali operativnih napakah job
    pade. Če Snyk javi samo dnevno omejitev brezplačnega API-ja
    (`analysis_error`, »Daily usage limit«), se to v komentarju izpiše kot
    opozorilo skupaj z uspešnim lokalnim `inspect` povzetkom, job pa ne pade
    (omogoča uporabo brezplačnega računa);
  - `opencode.json` uporablja neposredno mapo `mcp.<ime>` (združljivo z
    OpenCode in Snyk Agent Scanom), brez skrivnosti.

## 5. Preverjanje skladnosti s specifikacijami in ADR-ji

- GitHub Agentic Workflows niso na voljo (ni nameščenega `gh aw`, repozitorij
  nima omogočenih issue-jev, ni potrjenega dostopa GitHub Copilot/Education za
  to funkcionalnost). Zato uporabimo predvideno nadomestno pot s skillom.
- `.opencode/skills/spec-compliance/SKILL.md`:
  - opisuje, kako pridobiti spremembe združenega PR (npr. `gh pr diff`, seznam
    datotek, opis in povezane zahteve);
  - navodil, katere dokumente pregledati (`docs/specs/**/spec.md`,
    `docs/05-uporabniske-zgodbe.md`, `docs/03-podatkovni-model.md`,
    `docs/04-arhitektura-in-tehnoloski-sklad.md`, `docs/adr/*.md`);
  - zahteva povzetek z: oceno skladnosti, seznamom odstopanj v obliki
    `mesto v kodi` | `zahteva/ADR` | `predlagani popravek`, in oznako
    »ni mogoče presoditi« ob nejasni/manjkajoči dokumentaciji.
- Preizkus: izvedemo pregled PR #5 (US-11 priljubljeni izleti) proti
  `docs/specs/001-priljubljeni-izleti/spec.md`, US-11 in ADR 0015/0010; rezultat
  shranimo v `docs/specs/003-nadaljevanje-cicd/compliance-review-pr-5.md` in
  povzetek dodamo kot komentar na ta PR.

## 6. Vpliv na obstoječi cevovod

- Obstoječi jobi `lint`, `build`, `test` ostanejo; dodamo `e2e`.
- Deploy job ostane pogojen z `vars.DEPLOY_ENABLED == 'true'`. Ker je javno
  gostovanje onemogočeno, spremenljivko nastavimo na `false` in enak pogoj
  dodamo korakom gradnje/potiska Docker slike v GHCR, da se ob pushu na `main`
  ne ustvari nov javni paket.
- Workflow `CI/CD` je bil ročno onemogočen ob čiščenju clouda; po spremembah ga
  znova omogočimo, da se izvaja ob PR-jih.
- Za `main` nastavimo zaščito z obveznimi statusnimi preverjanji (`lint`,
  `build`, `test`, `e2e`, `MegaLinter`), da padec katerega koli prepreči
  združitev.

## 7. Testiranje in preverjanje

- Lokalno: `docker run` MegaLinter z `.mega-linter.yml` in `VALIDATE_ALL_CODEBASE`
  po potrebi vklopljenim za preverjanje celotnega repozitorija; nato PR run z
  `VALIDATE_ALL_CODEBASE=false`.
- Lokalno: Playwright testi proti lokalni PostgreSQL bazi (Docker) in
  zagnanemu backendu/frontendu; preveriti video ob namerno neuspešnem testu
  oziroma vsaj konfiguracijo `retain-on-failure`.
- GitHub Actions: odpreti PR, počakati na zelene check-e, preveriti komentarje
  in artefakte, nato preveriti, da je branch protection aktiven.

## 8. Tveganja in omilitve

| Tveganje | Omilitev |
|---|---|
| MegaLinter/ESLint 10 ne najde modulov v kontejnerju | `createRequire` v `eslint.config.mjs`, test v Dockerju |
| Semgrep registry pravila preveč hrupna | izbrati ciljni nabor pravil in popraviti najdbe ali dokumentirati izjeme |
| Trivy najde obstoječe ranljivosti v `package-lock.json` | posodobiti odvisnosti ali zavestno dokumentirati sprejeto tveganje |
| E2E testi se med sabo poškodujejo | zaporedno izvajanje, ločeni fiksturi po testih, seed pred vsakim jobom |
| Komentar na PR iz forka ne more biti objavljen | komentar le za PR iz istega repozitorija; check vseeno pade |
| `SNYK_TOKEN` ni nastavljen | uporabnik doda secret; workflow jasno sporoči napako v komentarju |
| Videoposnetek se ne naloži | `video: retain-on-failure`, upload `if: failure()` z `if-no-files-found: warn` in preverjen artifact URL |
| Deploy se nehote ponovno aktivira | `DEPLOY_ENABLED=false` in pogoj na Docker/GHCR korakih |

## 9. Uporabljeni skilli

- `write-adr` – ADR 0018, 0019, 0020.
- `spec-compliance` (nov) – preizkus na PR #5.
- `add-api-endpoint`/`add-frontend-page` se ne uporabljata, ker ni sprememb
  poslovne logike.

## 10. Definicija končanega

- [ ] 5 E2E testov teče lokalno in v CI, vsi zeleni.
- [ ] MegaLinter teče v PR, vsi obvezni linterji zeleni.
- [ ] Snyk Agent Scan workflow pravilno zazna spremembo agentske datoteke,
      objavi komentar in spoštuje izklopljen samodejni zagon MCP.
- [ ] Skill `spec-compliance` je preizkušen in poročilo je v repozitoriju.
- [ ] Branch protection za `main` zahteva obvezne check-e.
- [ ] README, AGENTS.md in ADR indeks so posodobljeni.
- [ ] PR ima zelene check-e in komentarje z rezultati orodij.
