# TripHarbor MCP server

MCP strežnik, prek katerega lahko kodirni agent bere in ureja podatke v
obstoječi TripHarbor aplikaciji. Strežnik ne dostopa do baze neposredno:
uporablja obstoječi REST API backenda in poseben agentski uporabniški račun.

```
Agent (OpenCode)
   │  MCP stdio
   ▼
mcp-server (TypeScript, @modelcontextprotocol/server)
   │  REST + JWT
   ▼
TripHarbor backend (/api/...)
   │
   ▼
PostgreSQL
```

- **Transport:** stdio (strežnik zažene MCP odjemalec, npr. OpenCode).
- **SDK:** uradni TypeScript SDK v2 (`@modelcontextprotocol/server`,
  `@modelcontextprotocol/client` v testu).
- **Validacija:** Zod v4; SDK vsak klic preveri pred izvajanjem.
- **Avtentikacija:** `POST /api/auth/login` z ločenim agentskim računom; JWT se
  hrani samo v pomnilniku procesa in se ob 401 obnovi.

## Zahteve

- Node.js 24+
- dosegljiv TripHarbor backend (lokalni `http://localhost:3000` ali produkcijski
  `https://tripharbor-api.onrender.com`)
- ločen uporabniški račun za agenta (vloga `PARTICIPANT` zadostuje)

## Nastavitev

```bash
cd mcp-server
npm ci
cp .env.example .env          # Windows: Copy-Item .env.example .env
```

V `.env` nastavite:

```env
TRIPHARBOR_API_URL=https://tripharbor-api.onrender.com
TRIPHARBOR_AGENT_EMAIL=mcp-agent@example.com
TRIPHARBOR_AGENT_PASSWORD=replace-with-a-strong-password
```

`.env` je gitignored in se ne commita. Če raje uporabljate okoljske
spremenljivke, jih nastavite v okolju, v katerem teče OpenCode.

### Ustvarjanje agentskega računa

Račun ustvarite z obstoječo registracijo (uporabite močno geslo, ki ni v
repozitoriju):

```bash
curl -X POST "$TRIPHARBOR_API_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"firstName":"MCP","lastName":"Agent","email":"mcp-agent@example.com","password":"REPLACE_WITH_STRONG_PASSWORD"}'
```

Za produkcijo priporočamo unikaten e-poštni naslov, npr.
`mcp-agent-<org>-<date>@example.com`. Račun je običajen udeleženec; ne
potrebuje administratorskih pravic.

### Zagon in povezava z OpenCode

```bash
npm run build
opencode mcp list
```

V `opencode.json` je strežnik že dodan:

```json
{
  "mcp": {
    "servers": {
      "tripharbor": {
        "type": "local",
        "command": ["node", "dist/index.js"],
        "cwd": "mcp-server"
      }
    }
  }
}
```

Uspešen izpis:

```text
✓ browse      connected
✓ playwright  connected
✓ tripharbor  connected
```

## Orodja

| Orodje | Vrsta | Argumenti | Namen |
|---|---|---|---|
| `list_published_trips` | read | `search?`, `category?`, `difficulty?`, `limit?` | iskanje objavljenih izletov; vrne ID-je za druga orodja |
| `get_trip_details` | read | `tripId` | podrobnosti izleta in program |
| `get_trip_expenses` | read | `tripId` | predvideni stroški in vsote po valuti |
| `get_my_favorites` | read | – | priljubljeni agentskega računa |
| `list_my_registrations` | read | – | prijave agentskega računa |
| `add_trip_to_favorites` | write | `tripId` | doda objavljen izlet med priljubljene |
| `remove_trip_from_favorites` | write | `tripId` | odstrani izlet iz priljubljenih (idempotentno) |

Vsi argumenti so opisani v JSON shemi, ki jo SDK generira iz Zod sheme. Napake
validacije SDK vrne kot `isError: true` z razumljivim sporočilom, ne da bi
poklical handler.

## Vir (resource)

- **URI:** `tripharbor://data-model`
- **MIME:** `text/markdown`
- **Vsebina:** `resources/data-model.md` – entitete, statusi, povezave in REST
  poti, ki jih strežnik uporablja.

Resource je namenjen temu, da agent pred klici razume IDs, statuse in omejitve
(npr. da so javno vidni samo `PUBLISHED` izleti in da se valute ne pretvarjajo).

## Primer uporabe z agentom

Agent dobi nalogo: *“Poišči izlet v Bledu, pokaži podrobnosti in ga shrani med
priljubljene.”*

1. `list_published_trips({ search: "Bled", limit: 5 })`
2. `get_trip_details({ tripId: "<uuid>" })`
3. `add_trip_to_favorites({ tripId: "<uuid>" })`
4. `get_my_favorites()` – potrditev
5. `remove_trip_from_favorites({ tripId: "<uuid>" })` – čiščenje testnega vnosa

Dejanski odgovor strežnika pri koraku 3 je na primer:

```json
{
  "message": "Trip added to favorites.",
  "data": {
    "id": "637d335c-571b-4fc0-854a-96062fb5a55c",
    "tripId": "a67e66db-ea99-440b-8234-206f0b6f598f",
    "createdAt": "2026-12-07T17:50:09.675Z"
  }
}
```

Primer je bil izveden prek OpenCode MCP integracije na produkcijskem API-ju;
vsi klici so šli skozi `tripharbor` strežnik, ne prek `curl`.

## Razvoj in preverjanje

```bash
cd mcp-server
npm run lint
npm run build
npm test        # zgradi dist/ in požene stdio smoke test
```

Smoke test `tests/smoke.ts` zažene strežnik kot podproces, se poveže z uradnim
MCP odjemalcem, preveri, da je na voljo 7 orodij, da se resource
`tripharbor://data-model` prebere in da Zod zavrne neveljaven UUID. Ne kliče
backenda.

## Varnost

- Uporabite ločen agentski račun; ne uporabljajte osebnega računa.
- Poverilnice samo v `mcp-server/.env` (gitignored) ali okoljskih spremenljivkah.
- V repozitoriju ni tokenov, gesel ali JWT-jev.
- Strežnik piše diagnostiko na `stderr`; `stdout` je rezerviran za MCP protokol.
- Write orodji sta omejeni na priljubljene; strežnik ne more prosto upravljati
  tujih izletov ali prijav.

## Odpravljanje težav

- **`tripharbor failed` / manjkajoče poverilnice:** preverite `mcp-server/.env`
  in ponovno zaženite `opencode mcp list`.
- **401:** geslo ali e-pošta agentskega računa nista pravilna; preverite login
  prek `POST /api/auth/login`.
- **Backend ni dosegljiv:** preverite `TRIPHARBOR_API_URL` in
  `GET /api/health`.
- **Spremembe v `src/`:** zaženite `npm run build`, ker OpenCode zažene
  `dist/index.js`.
- **`opencode mcp list` ne vidi strežnika:** preverite, da je v `opencode.json`
  `cwd` nastavljen na `mcp-server` in da je `dist/index.js` zgrajen.
