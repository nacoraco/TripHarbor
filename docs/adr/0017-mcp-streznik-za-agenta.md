# MCP strežnik za dostop agenta do aplikacije

- **Status:** Sprejeto
- **Datum:** 2026-12-07
- **Nadomešča:** Ni

## Kontekst in problem

Agent zna pisati kodo za TripHarbor, ne more pa samostojno brati in urejati
podatkov v aplikaciji. Za nalogo agentnega programiranja potrebujemo MCP
strežnik, ki agentu ponudi orodja za delo z obstoječim backendom, pri tem pa ne
sme neposredno dostopati do baze ali uporabljati osebnih poverilnic.

## Obravnavane možnosti

- Lokalni MCP strežnik prek stdio transporta, ki kliče obstoječi REST API in se
  prijavi z ločenim agentskim računom.
- Gostovan MCP strežnik prek Streamable HTTP na isti platformi kot backend.
- Neposreden dostop MCP strežnika do PostgreSQL baze.
- Razširitev backenda z novim API ključem samo za MCP.

## Sprejeta odločitev in utemeljitev

Izbran je lokalni stdio MCP strežnik v TypeScriptu z uradnim SDK
`@modelcontextprotocol/server`. Strežnik uporablja obstoječe REST poti in
ločen uporabniški račun, ki se prijavi prek `POST /api/auth/login`. Poverilnice
se preberejo iz okoljskih spremenljivk oziroma gitignored `mcp-server/.env`.
Neposreden dostop do baze bi obšel poslovna pravila in avtorizacijo; nov API
ključ bi zahteval dodatno avtentikacijsko pot v backendu, medtem ko JWT že
obstaja.

Stdio je izbran, ker je za kodirnega agenta najpreprostejši in ne potrebuje
javno dostopnega konca. Arhitektura ostaja pripravljena na kasnejši prehod na
Streamable HTTP, ker so orodja in API odjemalec ločeni od transporta.

## Posledice

**Pozitivne:**

- Agent dobi živa orodja brez spreminjanja obstoječega API-ja.
- Ločen račun in JWT ohranita avtorizacijo in omejitve aplikacije.
- Poverilnice niso v repozitoriju; strežnik teče lokalno.
- Orodja so tipizirana in validirana z Zod; smoke test preveri protokol.

**Negativne:**

- Za delovanje mora biti backend dosegljiv iz okolja, kjer teče agent.
- MCP strežnik ni del GitHub Actions cevovoda; preverja se lokalno.
- Če je gostovanje potrebno, bo treba dodati HTTP transport in avtentikacijo
  odjemalcev.

## Povezave

- [MCP strežnik README](../../mcp-server/README.md)
- [REST API in JSON](0013-rest-json.md)
- [JWT, bcrypt in middleware za dostop](0010-jwt-bcrypt-middleware.md)
