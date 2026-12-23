# Specifikacija 003 – Nadaljevanje CI/CD

- **Vir:** navodila naloge »Nadaljevanje CI/CD« (rok 6. 1. 2027)
- **Status:** Pripravljeno za implementacijo
- **Datum:** 2026-12-23
- **Lastnik:** razvojni agent in vzdrževalec repozitorija

## 1. Namen

Dopolniti obstoječi GitHub Actions cevovod TripHarbor s tremi sklopi preverjanj:

1. E2E testi v brskalniku za glavne uporabniške tokove,
2. MegaLinter za kakovost, podvajanje, varnost kode in ranljivosti odvisnosti,
3. varnostni pregled agentskih konfiguracij ter postopek preverjanja skladnosti
   sprememb s specifikacijami in ADR-ji.

Cevovod mora biti uporaben ob vsakem pull requestu v `main`, rezultate orodij pa
mora objaviti kot komentar na pull request.

## 2. Funkcionalne zahteve

- **FR-1 (E2E):** Pripravljenih je 5 E2E testov, ki pokrijejo glavne uporabniške
  tokove obstoječih funkcionalnosti. Vsak test izvede več povezanih korakov v
  brskalniku in preveri končni rezultat.
- **FR-2 (E2E v CI):** E2E testi se zaženejo ob pull requestu v `main`. Če test
  pade, job pade, videoposnetek neuspelega testa se naloži kot artefakt in
  povezava nanj se doda kot komentar k pull requestu.
- **FR-3 (MegaLinter):** V `.mega-linter.yml` je z `ENABLE_LINTERS` vključen
  MegaLinter z linterji za frontend in backend (TypeScript/TSX/JavaScript),
  preverjanjem potencialnih napak (nedosegljiva koda, prazno obravnavanje
  izjem), težav z vzdržljivostjo (neuporabljene spremenljivke, prevelika
  kompleksnost) ter `COPYPASTE_JSCPD`.
- **FR-4 (Podvajanje):** `.jscpd.json` nastavi prag podvajanja, nad katerim
  preverjanje pade. Iz pregleda so izločene nameščene odvisnosti, generirana koda
  in rezultati gradnje.
- **FR-5 (Agentske bližnjice):** Vključena so vsaj tri konkretna preverjanja za
  pogoste bližnjice pri agentnem razvoju: prazen `catch`, nedokončana
  implementacija (`NotImplementedError` oziroma `throw new Error("Not implemented")`)
  in pomotoma preskočeni oziroma izolirani testi (`test.skip`, `test.only`,
  `describe.skip`, `it.skip` ipd.). Preverjanja so lahko pravila obstoječih
  linterjev ali ciljna pravila v Semgrep.
- **FR-6 (Varnost):** Vključena sta `REPOSITORY_SEMGREP` z varnostnimi pravili za
  tehnološki sklad (TypeScript, React, Node/Express, OWASP, JWT) in
  `REPOSITORY_TRIVY` za znane ranljivosti v odvisnostih. Pregled zajame frontend
  in backend.
- **FR-7 (MegaLinter v CI):** MegaLinter se zažene ob pull requestu v `main`.
  Če katero od obveznih preverjanj pade, job pade, rezultati pa se dodajo kot
  komentar k pull requestu. Preverja se samo spremenjena koda
  (`VALIDATE_ALL_CODEBASE: false`).
- **FR-8 (Agentska konfiguracija):** V GitHub Actions je dodan Snyk Agent Scan
  (ali primerljivo orodje) za pregled skillov in podprtih agentskih/MCP
  konfiguracij. Workflow se zažene ob pull requestu v `main` samo, če se
  spremenijo datoteke agentske konfiguracije (npr. `SKILL.md`, `opencode.json`,
  `.mcp.json`, `.github/mcp.json`). Skener dobi konkretne poti, `SNYK_TOKEN` je
  shranjen kot GitHub Secret, samodejni zagon MCP strežnikov pa je izklopljen.
  Rezultat se doda kot komentar k pull requestu.
- **FR-9 (Skladnost s specifikacijami in ADR):** Ker GitHub Agentic Workflows v
  tem repozitoriju niso na voljo, je pripravljen `SKILL.md`, ki razvojnemu
  agentu poda navodila za pregled združenih sprememb glede na specifikacije,
  uporabniške zgodbe in ADR-je. Skill je preizkušen na spremembah enega pull
  requesta. Povzetek navaja mesto v kodi, ustrezno zahtevo ali ADR in predlagani
  popravek; če skladnosti ni mogoče presoditi, to označi.

## 3. Kriteriji sprejemljivosti

1. V repozitoriju je 5 E2E testov, ki tečejo prek Playwright Test v Chromiumu in
   pokrijejo: registracijo/prijavo in iskanje izletov, priljubljene izlete,
   prijavo in preklic prijave, sprejem prijave pri organizatorju ter upravljanje
   stroškov izleta.
2. E2E job se zažene v vsakem pull requestu v `main`; uporablja ločeno testno
   PostgreSQL bazo, migracije in deterministične testne podatke.
3. Če E2E test pade, GitHub Actions job ne uspe, videoposnetek neuspelega testa
   je v artefaktu `playwright-videos`, komentar na PR pa vsebuje povezavo do
   artefakta in seznama neuspešnih testov.
4. `.mega-linter.yml` vsebuje `ENABLE_LINTERS` z najmanj:
   `JAVASCRIPT_ES`, `TYPESCRIPT_ES`, `TSX_ESLINT`, `COPYPASTE_JSCPD`,
   `REPOSITORY_SEMGREP`, `REPOSITORY_TRIVY`.
5. In `COPYPASTE_JSCPD`, in vsi trije ESLint linterji, in Semgrep, in Trivy so
   obvezujoči (napaka pomeni neuspešen job).
6. Pravila v ESLint konfiguraciji zaznajo nedosegljivo kodo, prazne bloke,
   neuporabljene spremenljivke in previsoko kompleksnost funkcij.
7. `.github/linters/semgrep/agent-shortcuts.yml` vsebuje pravila za prazen
   `catch`, nedokončano implementacijo in preskočene/izolirane teste; Semgrep
   pravila se izvajajo kot del MegaLinterja.
8. `.jscpd.json` določa prag (3 %, nad izmerjeno podvojitvijo ~1,9 %) in izloča
   `node_modules`, `dist`, `coverage`, `test-results`, `playwright-report` ter
   generirane datoteke.
9. Trivy pregleda odvisnosti v `frontend/package-lock.json` in
   `backend/package-lock.json` (ter `mcp-server/package-lock.json`).
10. Workflow `MegaLinter` se zažene ob pull requestu v `main`, ob napaki objavi
    rezultate kot komentar k PR (GitHub Comment Reporter) in naloži poročila kot
    artefakt.
11. Workflow `Snyk Agent Scan` ima `pull_request` trigger z `paths` filtrom za
    agentske datoteke, uporablja `secrets.SNYK_TOKEN`, skenira konkretne mape
    in datoteke brez `--dangerously-run-mcp-servers` ter objavi rezultat kot
    komentar k PR tako ob uspehu kot ob napaki.
12. Skill `.opencode/skills/spec-compliance/SKILL.md` vsebuje navodila za
    primerjavo sprememb PR z ustreznimi specifikacijami/ADR-ji in format
    povzetka; njegov preizkus na enem pull requestu je shranjen v
    `docs/specs/003-nadaljevanje-cicd/compliance-review-pr-5.md`.
13. `README.md`, `AGENTS.md` in `docs/adr/README.md` opisujejo nova preverjanja,
    ukaze in odločitve.
14. Pull request z spremembami ima zelene obvezne check-e in komentarje z
    rezultati MegaLinterja, E2E testov ter Snyk Agent Scana; `main` ima
    zaščito, ki zahteva uspešne obvezne check-e.

## 4. Ne-funkcionalne zahteve

- Vsa orodja v CI tečejo brez shranjenih skrivnosti v repozitoriju; uporabljajo
  `GITHUB_TOKEN` oziroma GitHub Secret `SNYK_TOKEN`.
- Workflowi imajo minimalne pravice (`contents: read`, po potrebi
  `pull-requests: write`, `checks: write`, `issues: write`).
- E2E testi so deterministični in ne spreminjajo produkcijskih podatkov.
- Preverjanja so hitra do te mere, da so uporabna ob vsakem PR; uporabljajo
  predpomnjenje npm in Chromiuma, kjer je smiselno.
- Rezultati workflowov so razumljivi tudi v komentarju PR brez odpiranja logov.

## 5. Izven obsega

- Gostovanje aplikacije v cloudu (GitHub Pages in Render sta onemogočena;
  aplikacija se za predstavitev zažene lokalno).
- Pisanje novih poslovnih funkcionalnosti aplikacije.
- GitHub Agentic Workflows (ni dostopa) – nadomeščen s skillom.
- Spreminjanje podatkovnega modela ali migracij.

## 6. Odprta vprašanja

- Ali bo uporabnik dodal `SNYK_TOKEN` kot GitHub Secret? Workflow je pripravljen;
  brez skrivnosti Snyk Agent Scan ne more opraviti analize.
