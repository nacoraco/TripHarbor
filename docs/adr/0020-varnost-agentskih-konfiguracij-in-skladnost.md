# Varnost agentskih konfiguracij in preverjanje skladnosti

- **Status:** Sprejeto
- **Datum:** 2026-12-23
- **Nadomešča:** Ni

## Kontekst in problem

Repozitorij vsebuje agentske konfiguracije in skille (`opencode.json`,
`.opencode/skills/**`, `backend/.agents/skills/**` in kopije za Claude, Cursor
in Devin). Spremembe teh datotek lahko vnesejo varnostna tveganja (npr. skriti
ukazi, nevarni MCP strežniki, prompt injection) ali pa vplivajo na vedenje
agenta. Naloga zato zahteva:

1. varnostni pregled agentskih konfiguracij in MCP ob pull requestu, ki se
   zažene le ob spremembi teh datotek, rezultat pa doda kot komentar k PR;
2. preverjanje skladnosti združenih sprememb s specifikacijami in ADR-ji, bodisi
   z GitHub Agentic Workflows bodisi z navodili (SKILL.md) za razvojnega agenta.

## Obravnavane možnosti

- **Snyk Agent Scan** v ločenem GitHub Actions workflowu s `paths` filtrom in
  eksplicitnimi potmi, brez samodejnega zagona MCP strežnikov.
- Enak pregled znotraj MegaLinterja kot dodatni linter.
- Ročni pregled agentskih datotek brez orodja.
- Za skladnost: GitHub Agentic Workflows z agentom po združitvi PR, ki ob
  neskladju odpre issue.
- Za skladnost (nadomestno): skill `spec-compliance`, ki ga razvojni agent
  uporabi za pregled sprememb PR in pripravi strukturiran povzetek.

## Sprejeta odločitev in utemeljitev

Za varnost agentskih konfiguracij je izbran **Snyk Agent Scan** v ločenem
workflowu `.github/workflows/agent-scan.yml`. Workflow ima `pull_request` trigger
na `main` s `paths` filtrom za `SKILL.md`, `.opencode/**`, `opencode.json`,
`AGENTS.md`, MCP konfiguracije in sklope v `backend/.*/skills`. Skenerju
podamo konkretne poti, uporabimo `SNYK_TOKEN` iz GitHub Secrets in ne uporabimo
`--dangerously-run-mcp-servers`, zato se stdio MCP strežniki ne zaženejo
samodejno. Rezultat se shrani kot artefakt in objavi kot komentar k PR tudi ob
napaki. Snyk Agent Scan je izbran namesto vključitve v MegaLinter, ker lahko
izvaja lastne dinamične preverbe skillov in MCP konfiguracij ter ima namenski
CI način.

Za preverjanje skladnosti **GitHub Agentic Workflows niso na voljo** (v okolju
ni nameščen `gh aw`, repozitorij je fork brez omogočenih issue-jev in ni
potrjenega dostopa do te funkcije). Zato implementiramo predvideno nadomestno
pot: skill `.opencode/skills/spec-compliance/SKILL.md`, ki agentu predpiše
pregled sprememb PR proti `docs/specs/**/spec.md`, uporabniškim zgodbam,
podatkovnemu modelu, arhitekturi in ADR-jem. Povzetek mora za vsako odstopanje
navesti mesto v kodi, zahtevo ali ADR in predlagani popravek, ob pomanjkljivi
dokumentaciji pa označiti, da skladnosti ni mogoče presoditi. Skill preizkusimo
na PR #5 in poročilo shranimo v repozitorij.

## Posledice

**Pozitivne:**

- Varnostni pregled agentskih datotek teče samodejno ob vsaki spremembi, ne pa
  ob nepovezanih PR-jih.
- MCP strežniki se v PR pregledu ne zaženejo samodejno, kar zmanjša tveganje
  izvršitve neželene kode.
- Rezultat pregleda in povzetek skladnosti sta vidna kot komentar na PR.
- Skill za skladnost je uporaben lokalno in ga je mogoče kadarkoli nadgraditi v
  agentic workflow, ko bo dostop na voljo.

**Negativne:**

- Snyk Agent Scan zahteva GitHub Secret `SNYK_TOKEN` in brez njega analiza ne
  uspe.
- Skill za skladnost zahteva zagon agenta (ni avtomatski post-merge workflow);
  brez GitHub Agentic Workflows ostaja človeški/agentski korak.
- Workflow s `paths` filtrom se ne izvede, če se spremeni le dokumentacija brez
  agentskih datotek – takrat varnostni pregled ni smiseln.

## Povezave

- [Specifikacija 003 – Nadaljevanje CI/CD](../specs/003-nadaljevanje-cicd/spec.md)
- [Tehnični načrt 003](../specs/003-nadaljevanje-cicd/plan.md)
- [MCP strežnik za dostop agenta do aplikacije](0017-mcp-streznik-za-agenta.md)
- [MegaLinter kot vrata kakovosti in varnosti](0019-megalinter-kakovost-in-varnost.md)
