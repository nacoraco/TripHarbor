# Naloge 002 – Predvideni stroški izleta

## Priprava

- [x] Preberi US-14, podatkovni model in arhitekturo.
- [x] Preglej specifikacijo in načrt z uporabnikom.
- [x] Naloži skille `add-api-endpoint`, `add-frontend-page` in `write-adr`.

## Backend

- [x] Dodaš model `TripExpense` in relacijo v `Trip`.
- [x] Ustvariš aditivno migracijo `add_trip_expenses`.
- [x] Ustvariš `backend/src/routes/expenses.routes.ts`.
- [x] Poti registriraš v `backend/src/app.ts`.
- [x] Dodaš `tripExpense.deleteMany()` v `cleanDatabase()`.
- [x] Napišeš teste za branje, dodajanje, urejanje, brisanje, vsote, 400, 403 in 404.

## Frontend

- [x] Dodaš tipe in funkcije v `frontend/src/services/api.ts`.
- [x] Ustvariš komponento `frontend/src/components/TripExpenses.tsx`.
- [x] Komponento vključiš v `TripDetailsPage`.
- [x] Napišeš teste za API in komponento.

## Dokumentacija

- [x] Napišeš ADR 0016 in ga dodaš v indeks.
- [x] Označiš US-14 kot implementirano in povežeš specifikacijo.
- [x] Posodobiš README.

## Preverjanje in oddaja

- [x] `cd backend && npm run lint && npm test && npm run build`
- [x] `cd frontend && npm run lint && npm test && npm run build`
- [x] Preveriš UI (MCP Playwright ali OpenCode brskalnik).
- [ ] Commitneš, odpreš PR in počakaš na zelen CI.
