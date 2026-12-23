# MegaLinter kot vrata kakovosti in varnosti

- **Status:** Sprejeto
- **Datum:** 2026-12-23
- **Nadomešča:** Ni

## Kontekst in problem

Projekt že uporablja `oxlint` in Vitest, vendar cevovod nima celovitega
statičnega pregleda kakovosti, podvajanja kode in varnosti odvisnosti. Naloga
zahteva MegaLinter z linterji za frontend in backend, jscpd pragom, Semgrep in
Trivyjem, vključno s preverjanji pogostih agentskih bližnjic (prazen `catch`,
nedokončana implementacija, preskočeni/izolirani testi). Preverjati želimo samo
spremenjeno kodo ob pull requestu, ob napaki pa mora biti vsem jasno, kaj je
padlo in zakaj.

## Obravnavane možnosti

- **MegaLinter** z `ENABLE_LINTERS` (ESLint za JS/TS/TSX, jscpd, Semgrep,
  Trivy), lokalnimi Semgrep pravili in GitHub Comment Reporterjem.
- Ločeni GitHub Actions koraki za vsako orodje posebej (ESLint, jscpd, Semgrep,
  Trivy).
- Samo `oxlint` in obstoječi Vitest testi z ročnim varnostnim pregledom.
- MegaLinter s privzeto celotno bazo (`VALIDATE_ALL_CODEBASE: true`).

## Sprejeta odločitev in utemeljitev

Izbran je **MegaLinter** (`oxsecurity/megalinter@v10`) z omejenim naborom
linterjev in `VALIDATE_ALL_CODEBASE: false`. MegaLinter ponuja enoten zagon,
poročila, SARIF/artefakte in vgrajen GitHub Comment Reporter, zato ob padcu
katerega koli obveznega linterja job pade, rezultati pa so samodejno v komentarju
PR. Z limitiranim `ENABLE_LINTERS` se izognemo nepotrebnim jezikom in
nestabilnim linterjem, hkrati pa pokrijemo:

- **kakovost in vzdržljivost:** ESLint (`JAVASCRIPT_ES`, `TYPESCRIPT_ES`,
  `TSX_ESLINT`) s pravili `no-unreachable`, `no-empty`, `no-useless-catch`,
  `@typescript-eslint/no-unused-vars`, `complexity`, `max-depth`;
- **podvajanje:** `COPYPASTE_JSCPD` z `.jscpd.json` praga in izločenimi
  odvisnostmi, generirano kodo ter rezultati gradnje;
- **varnost kode:** `REPOSITORY_SEMGREP` z registrskimi pravili za naš sklad in
  lokalnimi pravili za agentske bližnjice;
- **varnost odvisnosti:** `REPOSITORY_TRIVY` za `frontend/` in `backend/`
  zaklenjene odvisnosti.

Lokalna Semgrep pravila so v `.github/linters/semgrep/agent-shortcuts.yml`, ker
pravila ESLint ne pokrijejo vseh jezikov in vzorcev enako natančno ter ker
želimo tri neodvisno preverljiva preverjanja agentskih bližnjic.

## Posledice

**Pozitivne:**

- Enoten, obvezujoč pregled kakovosti in varnosti na vsakem PR.
- Rezultati so vidni v komentarju PR, poročila pa kot artefakt.
- Preverja se le diff, kar ohranja hitrost; ročno lahko zaženemo celotno bazo.
- Ciljna pravila odkrivajo tipične bližnjice agentskega razvoja.

**Negativne:**

- MegaLinter Docker slika je velika in prvi zagon traja dlje.
- ESLint konfiguracija mora biti združljiva z ESLint 10 v MegaLinterju
  (`createRequire` za `@eslint/js` in `typescript-eslint`).
- Pravila Semgrepa/Trivyja se lahko ob posodobitvah spremenijo; redno jih je
  treba pregledovati in najdbe odpravljati ali dokumentirati.

## Povezave

- [Specifikacija 003 – Nadaljevanje CI/CD](../specs/003-nadaljevanje-cicd/spec.md)
- [Tehnični načrt 003](../specs/003-nadaljevanje-cicd/plan.md)
- [Playwright za E2E teste v CI/CD](0018-playwright-e2e-testi.md)
- [Varnost agentskih konfiguracij in preverjanje skladnosti](0020-varnost-agentskih-konfiguracij-in-skladnost.md)
