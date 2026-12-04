# Naloge 001 – Priljubljeni izleti

## Priprava

- [x] Preglej specifikacijo in načrt z uporabnikom.
- [x] Preberi `docs/03-podatkovni-model.md`, `docs/04-arhitektura-in-tehnoloski-sklad.md` in `docs/adr/0008-prisma-orm.md`.
- [x] Naloži skilla `add-api-endpoint`, `add-frontend-page` in `write-adr`.

## Backend

- [x] Dodaš model `Favorite` in relaciji v `backend/prisma/schema.prisma`.
- [x] Ustvariš migracijo `add_favorites` in jo preizkusiš na testni bazi.
- [x] Ustvariš `backend/src/routes/favorites.routes.ts`.
- [x] Poti registriraš v `backend/src/app.ts`.
- [x] Dodaš `favorite.deleteMany()` v `cleanDatabase()`.
- [x] Napišeš backend teste za dodajanje, duplikat, seznam, status, odstranitev, 401 in 404.

## Frontend

- [x] Dodaš tipe in funkcije v `frontend/src/services/api.ts`.
- [x] Ustvariš komponento `frontend/src/components/FavoriteButton.tsx`.
- [x] Gumb vključiš v `frontend/src/pages/TripDetailsPage.tsx`.
- [x] Ustvariš `frontend/src/pages/FavoritesPage.tsx`.
- [x] Dodaš pot `/favorites` v `frontend/src/App.tsx`.
- [x] Dodaš povezavo v `frontend/src/components/Navbar.tsx`.
- [x] Napišeš frontend teste za API klice in vedenje strani.

## Dokumentacija

- [x] Napišeš ADR `docs/adr/0015-priljubljeni-izleti-locena-tabela.md` in ga dodaš v indeks.
- [x] Označiš US-11 kot implementirano in povežeš specifikacijo.
- [x] Dodaš razdelek »Agentno programiranje« v `README.md`.

## Preverjanje in oddaja

- [x] `cd backend && npm run lint && npm test && npm run build`
- [x] `cd frontend && npm run lint && npm test && npm run build`
- [x] Preveriš UI z MCP Playwright.
- [ ] Commitneš in odpreš PR z opisom orodja, modela, ročnih posegov in uporabljenih skillov.
- [ ] Počakaš na zelen CI in ročni pregled.
