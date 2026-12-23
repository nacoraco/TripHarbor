# Playwright za E2E teste v CI/CD

- **Status:** Sprejeto
- **Datum:** 2026-12-23
- **Nadomešča:** Ni

## Kontekst in problem

Cevovod trenutno preverja le enotske in integracijske teste z Vitestom. Naloga
zahteva 5 E2E testov, ki v brskalniku izvedejo več povezanih korakov glavnih
uporabniških tokov, se zaženejo ob pull requestu v `main`, ob padcu pa
preprečijo združitev ter kot artefakt in komentar k PR ponudijo videoposnetek
neuspelega testa. Odločiti se moramo, katero orodje uporabiti in kako v CI
zagnati celotno aplikacijo.

## Obravnavane možnosti

- **Playwright Test** v `frontend/` z lokalnim Chromiumom, `webServer` za
  backend/frontend in PostgreSQL servisom v GitHub Actions.
- Cypress v `frontend/` z ločenim test runnerjem in lastnim upravljanjem
  videov.
- Ročni Selenium/WebDriver skripti brez testnega runnerja.
- Samo obstoječi Playwright MCP za ročno preverjanje UI brez avtomatiziranega
  zagona v CI.

## Sprejeta odločitev in utemeljitev

Izbran je **Playwright Test** (`@playwright/test`) v `frontend/e2e/`. Playwright
ima vgrajeno snemanje videoposnetkov, sledi in posnetkov ob napaki
(`video: 'retain-on-failure'`), več brskalniških kontekstov (potrebno za
hkratno delo organizatorja in udeleženca) ter `webServer` konfiguracijo, s katero
v CI poženemo obstoječi backend in produkcijski build frontenda brez dodatnih
orodij. Cypress je težji za več kontekstov in zahteva drugačno strukturo;
Selenium bi zahteval lastno runner skripto in upravljanje videov; Playwright MCP
je namenjen interaktivnemu delu agenta, ne ponovljivim CI testom.

V CI uporabimo ločeno PostgreSQL servisno bazo, fiksne testne podatke iz
`backend/scripts/seed-e2e.ts` in enega Chromium workerja, da so testi
deterministični. Rezultati se objavijo kot komentar na PR, ob neuspehu pa se
`frontend/test-results/` naloži kot artefakt `playwright-videos`.

## Posledice

**Pozitivne:**

- 5 E2E testov pokrije registracijo/prijavo, iskanje, priljubljene, prijavo in
  sprejem prijave ter upravljanje stroškov izleta.
- Videoposnetek in sled neuspelega testa se samodejno shranita in sta dostopna
  prek artefakta ter komentarja na PR.
- Testi tečejo proti lokalnemu PostgreSQL in buildom, brez zunanjih storitev.

**Negativne:**

- `@playwright/test` je nova razvojna odvisnost v `frontend/`, CI pa mora
  namestiti Chromium in zagnati PostgreSQL servis (daljši čas joba).
- E2E testi zahtevajo vzdrževanje fiksnih testnih podatkov in selektorjev ob
  spremembah UI besedil.
- Ob PR-jih iz fork-ov GitHub ne podeli pravice za komentar; check vseeno pade
  in artefakt je na voljo v teku workflowa.

## Povezave

- [Specifikacija 003 – Nadaljevanje CI/CD](../specs/003-nadaljevanje-cicd/spec.md)
- [Tehnični načrt 003](../specs/003-nadaljevanje-cicd/plan.md)
- [MegaLinter kot vrata kakovosti in varnosti](0019-megalinter-kakovost-in-varnost.md)
