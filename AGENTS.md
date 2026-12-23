# TripHarbor – navodila za kodirnega agenta

> Ta datoteka velja za celoten repozitorij. Preberi jo pred vsako večjo spremembo.

## Projekt

TripHarbor je aplikacija za odkrivanje in organizacijo skupinskih izletov.
Sestavljata jo ločena frontend in backend aplikacija ter PostgreSQL baza.

- `frontend/` – React 19, TypeScript, Vite, Tailwind CSS, React Router
- `backend/` – Node.js, Express 5, TypeScript, Prisma ORM, PostgreSQL
- `mcp-server/` – uradni MCP TypeScript SDK, orodja in vir za dostop do API-ja
- `docs/` – projektna dokumentacija, ADR-ji, wireframes in specifikacije
- `.github/workflows/ci-cd.yml`, `.github/workflows/mega-linter.yml`,
  `.github/workflows/agent-scan.yml` – lint, build, test, E2E, MegaLinter,
  Snyk Agent Scan in deploy cevovod

## Namestitev in zagon

Potrebuješ Node.js 24+, PostgreSQL in Git. Okoljske spremenljivke nikoli ne
commitaj; izhodišče so `.env.example` datoteke.

```bash
# Backend
cd backend
npm ci
cp .env.example .env          # Windows: Copy-Item .env.example .env
npx prisma migrate deploy
npx prisma generate
npm run dev                   # http://localhost:3000

# Frontend (v drugem terminalu)
cd frontend
npm ci
cp .env.example .env          # Windows: Copy-Item .env.example .env
npm run dev                   # http://localhost:5173
```

Za teste backend potrebuje še `TEST_DATABASE_URL` (glej
`backend/tests/test-env.ts`); testna baza se ustvari in migrira samodejno.

MCP strežnik: `cd mcp-server && npm ci && npm run lint && npm test` (test
najprej zgradi `dist/`). Poverilnice so v `mcp-server/.env` (gitignored).

## Lint, testi in build

```bash
cd backend
npm run lint
npm test                      # ali npm run test:coverage
npm run build
npm run typecheck

cd ../frontend
npm run lint
npm test                      # ali npm run test:coverage
npm run build
npm run test:e2e              # Playwright E2E (glej spodaj)
```

E2E testi potrebujejo ločeno PostgreSQL bazo (`DATABASE_URL`, npr. lokalni
container na portu 5434), migracije, `npm run e2e:seed` in build backenda ter
frontenda z `VITE_API_URL=http://localhost:3000`. Podrobnosti so v
`README.md` in `frontend/playwright.config.ts`.

**Pravilo:** pred vsako oddajo spremembe (commit/PR) poženi `lint` in teste v
vseh paketih. Če si spreminjal Prismo, pred tem zaženi `npx prisma generate`.
Če sprememba vpliva na build, zaženi še `npm run build`. Če ukaza ne moreš
izvesti (npr. ni baze), tega ne skrivaj – napiši, kaj ni bilo preverjeno.

## Dokumentacija

- `docs/05-uporabniske-zgodbe.md` – uporabniške zgodbe in kriteriji
  sprejemljivosti. Preberi pred implementacijo funkcionalnosti.
- `docs/02-funkcionalnosti-in-obseg.md` – obseg in prioritete.
- `docs/03-podatkovni-model.md` – podatkovni model; preberi pred spremembo sheme.
- `docs/04-arhitektura-in-tehnoloski-sklad.md` – arhitektura in tehnologije.
- `docs/adr/` – arhitekturne odločitve; preberi pred arhitekturno odločitvijo,
  novo odločitev zapiši po `docs/adr/adr-template.md`.
- `docs/wireframes/` – wireframe-i; preberi pred večjo UI spremembo.
- `docs/specs/<NNN>-<ime>/` – aktivna specifikacija, načrt in naloge. Preberi
  `spec.md`, `plan.md` in `tasks.md` pred delom na funkcionalnosti.

## Specifikacijski tok

1. Uporabniško zgodbo pretvori v `docs/specs/<NNN>-<ime>/spec.md` (zahteve,
   kriteriji sprejemljivosti, odprta vprašanja).
2. Pripravi `plan.md` (tehnični načrt, podatkovni model, API, UI, tveganja).
3. Razbij načrt v `tasks.md` in naloge sproti označuj.
4. Implementiraj skupaj s testi, nato poženi lint/teste in odpri PR.

## Konvencije

- TypeScript povsod; v backendu uporabljaj ESM in pri lokalnih importih
  končnico `.js` (npr. `../lib/prisma.js`).
- Backend: poti v `src/routes/*.routes.ts`, validacija z Zod, avtentikacija z
  `authenticate`, avtorizacija z `authorize`, napake posreduj z `next(error)`.
  Odgovori naj bodo oblike `{ data }` oziroma `{ message, data }`.
- Prisma: modeli v `PascalCase`, polja v `camelCase`, stolpci v `snake_case`
  prek `@map`, ID-ji `uuid`, indeksi in `@@map` po vzoru obstoječe sheme.
- Denarne vrednosti: v Prismi `Decimal(10,2)`, v API-odgovoru JSON število z
  največ dvema decimalkama; vsote grupiraj po valuti in ne pretvarjaj valut
  brez izrecne zahteve.
- Frontend: funkcijske komponente, Tailwind razredi, ikone iz `lucide-react`,
  API klici v `src/services/api.ts`, žeton iz `sessionStorage`
  (`tripharbor_token`). Vsaka stran naj ima stanja loading/error/empty.
- Testi: backend `supertest` + Vitest v `backend/tests/api.test.ts`, frontend
  Vitest + Testing Library v `frontend/tests/`. Testi naj pokrijejo srečno pot,
  robne primere in avtorizacijo.
- UI besedila so trenutno v angleščini; dokumentacija in commit sporočila v
  slovenščini ali angleščini, dosledno znotraj spremembe.
- Commit sporočila po Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`).
- Branches: `feature/<kratko-ime>`, `docs/<kratko-ime>`, `fix/<kratko-ime>`.

## Zaščitene datoteke – pred spremembo vprašaj uporabnika

- `backend/prisma/migrations/**` in `backend/prisma/schema.prisma` (migracije
  lahko uničijo podatke ali vplivajo na produkcijo),
- `.github/workflows/**` (cevovod in deploy),
- `.env`, `.env.*` in vse datoteke s skrivnostmi (`*.pem`, `*.key`, ...);
  izjema je `.env.example`, ki ne sme vsebovati pravih vrednosti,
- `package-lock.json` in `package.json` spreminjaj samo prek `npm` ukazov,
- konfiguracije produkcijskega okolja in deploy skripte.

Brez izrecne potrditve ne dodajaj novih odvisnosti, ne spreminjaj migracij in ne
izvajaj `prisma migrate reset` ali `git push --force`.

## Varnost in OpenCode

- Konfiguracija agenta je v `opencode.json`. Preveri jo z `opencode mcp list`.
- Dovoljenja blokirajo branje/urejanje `.env` in ključev, zahtevajo potrditev
  pred migracijami in workflowi ter prepovedujejo nevarne ukaze (`rm -rf`,
  `git push --force`, `git reset --hard`, `prisma migrate reset`).
- Če je ukaz blokiran, ne obhajaj omejitve; vprašaj uporabnika.
- MCP strežnik `playwright` je namenjen preverjanju UI. Zaženi `opencode mcp
  list`; če strežnik ni povezan, to zapiši v PR in ne trdi, da je bil preverjen.
- MCP strežnik `tripharbor` kliče API s posebnim agentskim računom. Poverilnice
  so samo v `mcp-server/.env` ali okoljskih spremenljivkah; ne commitaj jih.
- Skrivnosti (GitHub token, gesla, API ključi) naj bodo v okoljskih
  spremenljivkah, nikoli v `opencode.json` ali committanih datotekah.
- MegaLinter (`.mega-linter.yml`, `eslint.config.mjs`, `.jscpd.json`,
  `.github/linters/semgrep/`): ne izklapljaj obveznih preverjanj kakovosti,
  podvajanja in varnosti brez utemeljitve.
- Snyk Agent Scan se zažene ob spremembi agentskih datotek; `SNYK_TOKEN` je
  GitHub Secret, MCP strežnikov v PR pregledu ne zaganjaj samodejno
  (`--dangerously-run-mcp-servers` je prepovedan).

## Skills

Pred ponavljajočim se postopkom naloži ustrezen skill iz `.opencode/skills/`:

- `add-api-endpoint` – nova API pot, validacija, avtorizacija in testi,
- `add-frontend-page` – nova stran/komponenta, routing in API integracija,
- `write-adr` – zapis arhitekturne odločitve,
- `tripharbor-mcp` – iskanje izletov, podrobnosti, priljubljeni in prijave
  prek MCP strežnika `tripharbor`,
- `spec-compliance` – pregled sprememb PR glede na specifikacije, uporabniške
  zgodbe in ADR-je (povzetek z odstopanji in predlaganimi popravki).

## PR

V opisu PR navedi uporabljeno orodje in model, število ročnih posegov ter kaj
si zaradi tega dodal v `AGENTS.md` ali skille. PR naj bo majhen, cevovod zelen,
spremembe pa ročno pregledane pred združitvijo v `main`.
