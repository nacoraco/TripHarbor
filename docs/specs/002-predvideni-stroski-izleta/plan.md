# Tehnični načrt 002 – Predvideni stroški izleta

## 1. Povzetek

Dodamo tabelo `trip_expenses`, CRUD poti pod `/api/trips/:tripId/expenses` in
komponento `TripExpenses`, ki se prikaže na strani podrobnosti izleta.
Organizator lastnik lahko postavke dodaja, ureja in briše; vsi obiskovalci
objavljenega izleta jih lahko berejo.

## 2. Podatkovni model

```prisma
model TripExpense {
  id          String   @id @default(uuid()) @db.Uuid
  tripId      String   @map("trip_id") @db.Uuid
  description String
  amount      Decimal  @db.Decimal(10, 2)
  currency    String   @db.VarChar(3)
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  trip Trip @relation(fields: [tripId], references: [id], onDelete: Cascade)

  @@index([tripId])
  @@map("trip_expenses")
}
```

- `amount` je vedno pozitiven in shranjen na dve decimalki.
- `currency` je trimestna koda v velikih črkah (npr. `EUR`).
- `onDelete: Cascade` počisti postavke ob brisanju izleta.
- Aditivna migracija `add_trip_expenses`; brez sprememb obstoječih tabel.
- ADR: `docs/adr/0016-predvideni-stroski-locena-tabela.md`.

## 3. API

| Metoda | Pot | Dostop | Namen |
|---|---|---|---|
| GET | `/api/trips/:tripId/expenses` | javno za objavljen izlet | seznam postavk in vsote po valuti |
| POST | `/api/trips/:tripId/expenses` | ORGANIZER lastnik | dodaj postavko |
| PATCH | `/api/trips/:tripId/expenses/:expenseId` | ORGANIZER lastnik | uredi postavko |
| DELETE | `/api/trips/:tripId/expenses/:expenseId` | ORGANIZER lastnik | odstrani postavko |

- `tripId` in `expenseId` sta UUID; neveljaven ID → 400.
- GET vrne 404, če izlet ne obstaja ali ni `PUBLISHED`.
- POST/PATCH/DELETE preverita lastništvo izleta; tuj organizator → 403.
- POST/PATCH validirata:
  - `description`: 1–120 znakov, obrezano,
  - `amount`: pozitivno število, največ dve decimalki, največ 99.999.999,99,
  - `currency`: tri črke, normalizirano v velike črke.
- GET odgovor:

```json
{
  "data": {
    "expenses": [
      { "id": "...", "description": "Bus", "amount": 120.5, "currency": "EUR" }
    ],
    "totals": [{ "currency": "EUR", "total": 120.5 }]
  }
}
```

- Vsote se izračunajo v aplikaciji iz vseh postavk in zaokrožijo na dve
  decimalki; valute se ne pretvarjajo.

## 4. Frontend

- `frontend/src/services/api.ts` dobi tipe `TripExpense`,
  `TripExpenseTotals` in funkcije `getTripExpenses`, `createTripExpense`,
  `updateTripExpense`, `deleteTripExpense`.
- Nova komponenta `TripExpenses`:
  - naloži postavke ob prikazu,
  - prikaže seznam, vsote po valuti in opozorilo »Estimates only«,
  - organizatorju lastniku prikaže obrazec za dodajanje ter gumba Edit/Delete,
  - urejanje uporabi isti obrazec in PATCH,
  - po vsaki spremembi ponovno naloži seznam, da so vsote sveže.
- `TripDetailsPage` vključi komponento med »Trip Information« in »Trip
  Itinerary« ter ji poda `canManage`.
- Brez nove poti in brez spremembe navigacije.

## 5. Testi

### Backend (`backend/tests/api.test.ts`)

- dodajanje in branje postavk na objavljenem izletu,
- vsote po valuti (EUR + EUR, ločen USD),
- ureditev in brisanje ter posodobljena vsota,
- zavrnitev neveljavnega zneska/valute (400),
- tuj organizator (403), udeleženec pri pisanju (403),
- neobjavljen izlet (404),
- neprijavljen bralec lahko bere objavljen izlet.

V `cleanDatabase()` dodamo `prisma.tripExpense.deleteMany()` pred brisanjem
izletov.

### Frontend

- `tests/api.test.ts`: poti, metode in Authorization glave.
- `tests/TripExpenses.test.tsx`: prikaz vsot, dodajanje in brisanje z
  mockanim API-jem.

## 6. Vpliv na cevovod

- Migracija se izvede v testnem jobu prek obstoječega `global-setup.ts`.
- Lint/test/build ostanejo nespremenjeni.
- Dockerfile že izvaja `prisma migrate deploy` ob zagonu.

## 7. Tveganja in omilitve

| Tveganje | Omilitev |
|---|---|
| Napaka pri seštevanju decimalnih vrednosti | Decimal v bazi, zaokroževanje na 2 decimalki v API-ju |
| Mešanje valut | vsota se grupira po valuti; brez pretvorbe |
| Nepooblaščeno upravljanje | preverjanje `trip.organizerId === req.user.id` |
| Neveljavni zneski | Zod validacija na meji + decimalno polje v bazi |

## 8. Uporabljeni skilli

- `add-api-endpoint` – poti, validacija, avtorizacija, testi.
- `add-frontend-page` – storitveni sloj, komponenta, integracija, testi.
- `write-adr` – odločitev o ločeni tabeli in decimalnem modelu.

## 9. Definicija končanega

- [ ] model in migracija sta v repozitoriju,
- [ ] vse štiri poti delujejo in imajo teste,
- [ ] organizator lahko dodaja/ureja/briše, udeleženec vidi postavke in vsote,
- [ ] `npm run lint`, `npm test` in `npm run build` uspejo v obeh paketih,
- [ ] CI na PR je zelen,
- [ ] README in `tasks.md` sta posodobljena.
