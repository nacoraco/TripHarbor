# TripHarbor

TripHarbor je spletna aplikacija za odkrivanje, načrtovanje in organizacijo skupinskih izletov. Udeležencem omogoča iskanje izletov, pregled podrobnosti in prijavo na izlete. Organizatorji lahko pripravljajo programe aktivnosti in upravljajo prijave, administratorji pa odobravajo objave izletov.

## Uporabljene tehnologije

- **Frontend:** React, TypeScript, Tailwind CSS, React Router, Vite
- **Backend:** Node.js, Express, TypeScript
- **Podatkovna baza:** PostgreSQL
- **ORM:** Prisma ORM, Prisma Migrate
- **Avtentikacija:** JWT, bcrypt
- **Validacija podatkov:** Zod
- **Zemljevid:** MapLibre GL JS, OpenFreeMap, Geoapify
- **Razvojna orodja:** Docker Compose, Git, GitHub

## Status in namestitev

[![CI/CD](https://github.com/nacoraco/TripHarbor/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/nacoraco/TripHarbor/actions/workflows/ci-cd.yml)

Cevovod GitHub Actions se zažene ob pull requestu in ob pushu na `main`:

- jobi `lint`, `build`, `test` in `e2e` preverijo kakovost kode, zgradijo
  frontend/backend, poženejo enotske/integracijske teste s poročilom o pokritosti
  ter 5 Playwright E2E testov v brskalniku; ob padcu E2E testa se videoposnetek
  naloži kot artefakt `playwright-videos` in poveže v komentarju PR;
- workflow `MegaLinter` se zažene ob PR v `main` in preverja spremenjeno kodo z
  ESLint linterji, jscpd, Semgrep (varnostna pravila in pravila za agentske
  bližnjice) ter Trivy; rezultati so v komentarju PR in artefaktu;
- workflow `Snyk Agent Scan` se zažene ob PR v `main` le, če se spremenijo
  agentske/MCP datoteke, in rezultat doda kot komentar PR (zahteva GitHub Secret
  `SNYK_TOKEN`; MCP strežniki se samodejno ne zaženejo);
- job `deploy` se izvede samo ob pushu na `main`, ko uspejo vsi prejšnji jobi in
  je spremenljivka `DEPLOY_ENABLED` enaka `true`. Javno gostovanje je trenutno
  onemogočeno (`DEPLOY_ENABLED=false`), zato se uporablja lokalni zagon.

## Lokalni zagon

### Predpogoji

Za lokalni zagon aplikacije potrebujete:

- Node.js in npm
- PostgreSQL
- Git

### 1. Kloniranje repozitorija

```bash
git clone https://github.com/nacoraco/TripHarbor.git
cd TripHarbor
```

### 2. Nastavitev podatkovne baze

V PostgreSQL ustvarite podatkovno bazo `tripharbor` in uporabnika `tripharbor_user` z ustreznimi pravicami za dostop do podatkovne baze.

Povezava s podatkovno bazo se nastavi v datoteki `backend/.env` s spremenljivko `DATABASE_URL`.

### 3. Namestitev in zagon backenda

V terminalu izvedite:

```bash
cd backend
npm install
```

V direktoriju `backend/` ustvarite datoteko `.env` in nastavite naslednje okoljske spremenljivke:

```env
PORT=3000
FRONTEND_URL=http://localhost:5173
DATABASE_URL="postgresql://tripharbor_user:YOUR_PASSWORD@localhost:5432/tripharbor?schema=public"
JWT_SECRET=replace_with_a_secure_random_secret
GEOAPIFY_API_KEY=
```

Vrednost `YOUR_PASSWORD` zamenjajte z geslom uporabnika PostgreSQL, `JWT_SECRET` pa z varno naključno vrednostjo.

Izvedite migracije podatkovne baze in generirajte Prisma Client:

```bash
npx prisma migrate deploy
npx prisma generate
```

Zaženite backend:

```bash
npm run dev
```

Backend je dostopen na naslovu `http://localhost:3000`.

### 4. Namestitev in zagon frontenda

Odprite nov terminal v glavnem direktoriju projekta in izvedite:

```bash
cd frontend
npm install
npm run dev
```

Frontend je dostopen na naslovu `http://localhost:5173`.

Backend in frontend morata med uporabo aplikacije delovati sočasno. Za iskanje destinacij nastavite `VITE_GEOAPIFY_API_KEY` v `frontend/.env`, za backend pa `GEOAPIFY_API_KEY` v `backend/.env`. Brez ključa osnovni pregled izletov deluje, iskanje novih destinacij pa ne.

### 5. Administratorski račun

Za ustvarjanje administratorskega računa je na voljo skripta `backend/scripts/create-admin.ts`.

V datoteki `backend/.env` nastavite dodatni okoljski spremenljivki:

```env
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="replace-with-a-secure-password"
```

Administratorsko geslo mora vsebovati najmanj 12 znakov. Skripta ustvari račun z vlogo `ADMIN` in geslo varno shrani z uporabo bcrypt.

Skripto za ustvarjanje administratorskega računa zaženite po uspešni nastavitvi podatkovne baze in izvedbi migracij.

### 6. Testi in preverjanje kakovosti

```bash
cd backend
npm run lint
npm test
npm run test:coverage

cd ../frontend
npm run lint
npm test
npm run test:coverage
```

### 7. E2E testi in MegaLinter

E2E testi uporabljajo Playwright v `frontend/e2e/` in ločeno PostgreSQL bazo.
Za lokalni zagon pripravi bazo (npr. Docker container
`postgres:17-alpine` na portu `5434` z bazo `tripharbor_e2e`), izvedi migracije,
seed in build:

```bash
# backend (DATABASE_URL kaže na lokalno testno bazo, npr. localhost:5434)
cd backend
npx prisma migrate deploy
npm run e2e:seed
npm run build

# frontend
cd ../frontend
npx playwright install chromium
VITE_API_URL=http://localhost:3000 npm run build
FRONTEND_URL=http://localhost:4173 \
  DATABASE_URL="postgresql://tripharbor_user:tripharbor@localhost:5434/tripharbor_e2e?schema=public" \
  JWT_SECRET="tripharbor-e2e-jwt-secret-at-least-32-characters" \
  npm run test:e2e
```

Playwright samodejno zažene backend (`npm run start`) in `vite preview` na
portu `4173`; ob neuspelem testu shrani videoposnetek v
`frontend/test-results/`. V CI se ob neuspehu video naloži kot artefakt in
poveže v komentar PR.

MegaLinter lahko zaženeš lokalno z Dockerjem (celotna baza):

```bash
docker run --rm -v "$PWD:/tmp/lint" \
  -e VALIDATE_ALL_CODEBASE=true \
  ghcr.io/oxsecurity/megalinter:v10
```

Konfiguracija je v `.mega-linter.yml`, `.jscpd.json`, `eslint.config.mjs` in
`.github/linters/semgrep/agent-shortcuts.yml`.


## Agentno programiranje

Projekt je pripravljen za delo s kodirnim agentom **OpenCode** (V2). Uporabljen
model je **DeepSeek V4.1 Flash 1017** prek ponudnika `opencode-go`; model lahko
zamenjate v OpenCode ali z ukazom `/models`.

### Zagon agenta

1. Namestite [OpenCode](https://opencode.ai/) in v korenu repozitorija zaženite
   `opencode`.
2. OpenCode samodejno prebere `AGENTS.md`, `opencode.json` in skille v
   `.opencode/skills/`.
3. Preverite MCP povezavo:

   ```bash
   opencode mcp list
   ```

   Uspešen izpis vsebuje `browse connected`, `playwright connected` in
   `tripharbor connected`. Za `tripharbor` so potrebne poverilnice agentskega
   računa v `mcp-server/.env` (gitignored); podrobnosti so v
   [`mcp-server/README.md`](mcp-server/README.md). Za Playwright MCP so potrebni
   samo lokalni brskalnik in nameščene odvisnosti.

### Datoteke za agenta

| Pot | Namen |
|---|---|
| `AGENTS.md` | ukazi, struktura, konvencije, zaščitene datoteke in varnostna pravila |
| `opencode.json` | MCP strežnik, formatter hook in dovoljenja (`.env`, ključi, nevarni ukazi) |
| `.opencode/skills/add-api-endpoint/SKILL.md` | postopek za novo Express pot, validacijo, avtorizacijo in teste |
| `.opencode/skills/add-frontend-page/SKILL.md` | postopek za novo React stran, routing, API in teste |
| `.opencode/skills/write-adr/SKILL.md` | postopek za zapis arhitekturne odločitve |
| `.opencode/skills/tripharbor-mcp/SKILL.md` | postopek za uporabo MCP strežnika `tripharbor` |
| `.opencode/skills/spec-compliance/SKILL.md` | navodila za pregled skladnosti sprememb PR s specifikacijami in ADR-ji |
| `scripts/lint-changed.mjs` | zažene `oxlint --fix` na urejeni datoteki (formatter hook) |
| `scripts/agent-scan-report.mjs` | ovrednoti JSON izhod Snyk Agent Scana in pripravi povzetek za PR |
| `mcp-server/` | MCP strežnik z orodji in virom za dostop do API-ja |
| `mcp-server/README.md` | zagon, orodja, vir, primer uporabe in varnost |
| `docs/specs/001-priljubljeni-izleti/` | specifikacija, načrt in naloge za US-11 |
| `docs/specs/002-predvideni-stroski-izleta/` | specifikacija, načrt in naloge za US-14 |
| `docs/specs/003-nadaljevanje-cicd/` | specifikacija, načrt, naloge in preizkus skilla za nadaljevanje CI/CD |
| `docs/adr/0015-priljubljeni-izleti-locena-tabela.md` | odločitev o podatkovnem modelu priljubljenih |
| `docs/adr/0016-predvideni-stroski-locena-tabela.md` | odločitev o podatkovnem modelu stroškov |
| `docs/adr/0018-playwright-e2e-testi.md` | odločitev o Playwright E2E testih v CI/CD |
| `docs/adr/0019-megalinter-kakovost-in-varnost.md` | odločitev o MegaLinterju, Semgrepu in Trivyju |
| `docs/adr/0020-varnost-agentskih-konfiguracij-in-skladnost.md` | odločitev o Snyk Agent Scanu in skillu za skladnost |
| `docs/05-uporabniske-zgodbe.md` | vir uporabniških zgodb in kriterijev sprejemljivosti |

### Varnost in povratne informacije

- Agent ne sme brati ali urejati `.env` datotek in zasebnih ključev; izjema so
  `.env.example` predloge brez skrivnosti.
- Pred spremembo migracij, Prisma sheme in `.github/workflows/` je potrebna
  izrecna potrditev uporabnika.
- Ukazi `rm -rf`, `git push --force`, `git reset --hard`, `git clean -f` in
  `prisma migrate reset` so blokirani.
- Ob vsaki spremembi TypeScript datoteke se samodejno požene `oxlint --fix`.
- Pred oddajo mora agent zagnati `npm run lint` in `npm test` v `backend/`,
  `frontend/` in `mcp-server/`; rezultati so del istega GitHub Actions cevovoda
  kot prej.
- MegaLinter v PR preverja kakovost, podvajanje in varnost; ne izklapljaj
  obveznih linterjev brez utemeljitve. Snyk Agent Scan zahteva GitHub Secret
  `SNYK_TOKEN` in ne zažene MCP strežnikov samodejno.
- Za pregled skladnosti sprememb s specifikacijami in ADR-ji uporabi skill
  `spec-compliance`.

### Razvoj po specifikacijskem toku

Za novo funkcionalnost se najprej pripravi `docs/specs/<NNN>-<ime>/spec.md`,
nato `plan.md` in `tasks.md`. Implementacija sledi nalogam, na koncu pa se odpre
PR z opisom uporabljenega orodja, modela, ročnih posegov in uporabljenih
skillov. Za US-11 in US-14 so bili uporabljeni skilli `add-api-endpoint`,
`add-frontend-page` in `write-adr`.

### MCP strežnik TripHarbor

V `mcp-server/` je ločen MCP strežnik, ki ga OpenCode zažene prek stdio
transporta. Strežnik se prijavi z lastnim agentskim računom in kliče obstoječi
REST API. Ponuja sedem orodij (branje izletov, podrobnosti, stroškov,
priljubljenih in prijav ter dodajanje/odstranjevanje priljubljenih) in vir
`tripharbor://data-model`.

```bash
cd mcp-server
npm ci
cp .env.example .env   # vnesite URL API-ja in poverilnice agentskega računa
npm run build
opencode mcp list      # pričakovan izpis: tripharbor connected
```

Podrobnosti, tabela orodij in primer uporabe z agentom so v
[`mcp-server/README.md`](mcp-server/README.md).

## Dokumentacija

Projektna dokumentacija je shranjena v direktoriju [`docs/`](docs/).

- [Zasnova rešitve](docs/01-zasnova-resitve.md)
- [Funkcionalnosti in obseg](docs/02-funkcionalnosti-in-obseg.md)
- [Podatkovni model](docs/03-podatkovni-model.md)
- [Arhitektura in tehnološki sklad](docs/04-arhitektura-in-tehnoloski-sklad.md)
- [Uporabniške zgodbe](docs/05-uporabniske-zgodbe.md)
- [Wireframes](docs/06-wireframes.md)
- [Arhitekturne odločitve (ADR)](docs/adr/)
- [Specifikacija 001 – Priljubljeni izleti](docs/specs/001-priljubljeni-izleti/spec.md)
- [Specifikacija 002 – Predvideni stroški izleta](docs/specs/002-predvideni-stroski-izleta/spec.md)
- [Specifikacija 003 – Nadaljevanje CI/CD](docs/specs/003-nadaljevanje-cicd/spec.md)

## Struktura projekta

- `frontend/` – odjemalski del aplikacije
  - `src/components/` – ponovno uporabne komponente uporabniškega vmesnika
  - `src/pages/` – strani aplikacije
  - `src/services/` – komunikacija z zalednim API-jem
- `backend/` – strežniški del aplikacije
  - `src/routes/` – definicije API-poti
  - `prisma/` – podatkovni model in migracije podatkovne baze
  - `scripts/` – pomožne skripte za upravljanje aplikacije
- `mcp-server/` – MCP strežnik za dostop agenta do aplikacije
  - `src/` – orodja, API odjemalec in konfiguracija
  - `resources/` – statični vir s podatkovnim modelom
  - `tests/` – stdio smoke test
- `docs/` – projektna dokumentacija
  - `adr/` – zapisi arhitekturnih odločitev
