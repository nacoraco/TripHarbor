# Tehnični načrt 001 – Priljubljeni izleti

## 1. Povzetek

Dodamo novo tabelo `favorites`, ki povezuje uporabnika in izlet z unikatno
omejitvijo. Backend ponudi štiri REST poti pod `/api`, frontend pa gumb na
strani podrobnosti izleta in novo zaščiteno stran `/favorites`.

## 2. Podatkovni model

```prisma
model Favorite {
  id        String   @id @default(uuid()) @db.Uuid
  userId    String   @map("user_id") @db.Uuid
  tripId    String   @map("trip_id") @db.Uuid
  createdAt DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  trip Trip @relation(fields: [tripId], references: [id], onDelete: Cascade)

  @@unique([userId, tripId])
  @@index([userId])
  @@index([tripId])
  @@map("favorites")
}
```

- `@@unique([userId, tripId])` prepreči podvojene zapise tudi ob sočasnih
  zahtevah.
- `onDelete: Cascade` počisti priljubljene ob brisanju uporabnika ali izleta.
- Nova migracija `add_favorites`; brez spreminjanja obstoječih tabel razen
  dodajanja relacij v Prisma schemo.
- ADR: `docs/adr/0015-priljubljeni-izleti-locena-tabela.md`.

## 3. API

| Metoda | Pot | Dostop | Namen |
|---|---|---|---|
| GET | `/api/users/me/favorites` | prijavljen | seznam lastnih priljubljenih objavljenih izletov |
| GET | `/api/trips/:tripId/favorites/me` | prijavljen | ali je izlet med priljubljenimi |
| POST | `/api/trips/:tripId/favorites` | PARTICIPANT, ORGANIZER | dodaj med priljubljene |
| DELETE | `/api/trips/:tripId/favorites` | PARTICIPANT, ORGANIZER | odstrani iz priljubljenih |

- `tripId` se validira z Zod UUID; neveljaven ID → 400.
- POST preveri, da izlet obstaja in ima status `PUBLISHED`; sicer 404.
- Ob duplikatu `P2002` ali obstoječem zapisu → 409.
- DELETE je idempotenten: uspe tudi, če zapisa ni.
- GET seznama vrne `{ data: FavoriteTrip[] }`, kjer vsak element vsebuje
  `id`, `createdAt` in `trip` z osnovnimi podatki ter organizatorjem in
  destinacijo.
- Vsi odgovori napak uporabljajo `{ message }`.

## 4. Frontend

- `frontend/src/services/api.ts` dobi tipe `FavoriteTrip` in funkcije
  `getMyFavorites`, `getTripFavoriteStatus`, `addTripFavorite`,
  `removeTripFavorite`.
- Nova komponenta `FavoriteButton` na strani podrobnosti izleta:
  - ob prijavi naloži status, prikaže »Save to favorites« oz. »Saved«,
  - med shranjevanjem onemogoči gumb, napako prikaže z `role="alert"`,
  - skrije se za administratorje in neprijavljene uporabnike.
- Nova stran `FavoritesPage` na `/favorites`:
  - zaščitena z `ProtectedRoute` za `PARTICIPANT` in `ORGANIZER`,
  - kartice z naslovom, destinacijo, datumi, organizatorjem in povezavo na
    podrobnosti,
  - gumb za odstranitev, prazno stanje in povezava na `/trips`.
- Navigacija: povezava »Favorites« v `Navbar` za prijavljene ne-admin uporabnike.

## 5. Testi

### Backend (`backend/tests/api.test.ts`)

- dodajanje priljubljenega, status in seznam,
- duplikat → 409,
- odstranitev in idempotentna ponovna odstranitev,
- neobjavljen izlet → 404,
- brez žetona → 401,
- uporabnik ne vidi priljubljenih drugega uporabnika.

V `cleanDatabase()` dodamo `prisma.favorite.deleteMany()` pred brisanjem
izletov in uporabnikov.

### Frontend (`frontend/tests/api.test.ts`)

- GET seznama pošlje `Authorization` glavo,
- POST/DELETE uporabita pravilno pot in metodo,
- napaka strežnika se pretvori v `Error` s sporočilom.

## 6. Vpliv na cevovod

- Migracija se izvede v testnem jobu prek obstoječega `global-setup.ts`
  (`prisma migrate deploy`).
- Lint in testi so del obstoječega CI; novih korakov ne potrebujemo.
- Deploy se ne spreminja.

## 7. Tveganja in omilitve

| Tveganje | Omilitev |
|---|---|
| Podvojeni zapisi ob dvojnem kliku | unikatni indeks + 409 + onemogočen gumb med zahtevo |
| Uhajanje priljubljenih med uporabniki | vsi poizvedbi vezani na `req.user.id` |
| Prikaz neobjavljenih izletov | filter `trip.status = 'PUBLISHED'` |
| Migracija na produkciji | samo aditivna tabela; brez sprememb obstoječih stolpcev |

## 8. Uporabljeni skilli

- `add-api-endpoint` – poti, validacija, avtorizacija, testi.
- `add-frontend-page` – storitveni sloj, stran, routing, navigacija.
- `write-adr` – odločitev o ločeni tabeli.

## 9. Definicija končanega

- [ ] migracija in Prisma model sta v repozitoriju,
- [ ] vse štiri poti delujejo in imajo teste,
- [ ] stran in gumb sta uporabna na namizju in mobilnem prikazu,
- [ ] `npm run lint`, `npm test` in `npm run build` uspejo v obeh paketih,
- [ ] CI na PR je zelen,
- [ ] README in `tasks.md` sta posodobljena.
