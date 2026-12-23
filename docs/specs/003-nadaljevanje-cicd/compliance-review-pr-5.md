# Preizkus skilla `spec-compliance` – PR #5

- **Pull request:** #5 »Agentno programiranje: OpenCode setup + US-11 priljubljeni izleti«
  (združen 4. 12. 2026, merge commit `767663ca0413c5122a52fe8404ceca1a13281aec`)
- **Uporabljeni skill:** `.opencode/skills/spec-compliance/SKILL.md`
- **Pregledani dokumenti:** `docs/05-uporabniske-zgodbe.md` (US-11),
  `docs/specs/001-priljubljeni-izleti/spec.md`, `plan.md`, `tasks.md`,
  `docs/adr/0015-priljubljeni-izleti-locena-tabela.md`,
  `docs/adr/0010-jwt-bcrypt-middleware.md`,
  `docs/adr/0013-rest-json.md`, `docs/adr/0008-prisma-orm.md`
- **Datum pregleda:** 2026-12-23

## Povzetek

Spremembe PR #5 so v glavnem skladne s specifikacijo 001 in ADR 0015:
podatkovni model uporablja ločeno tabelo `favorites` z unikatno omejitvijo
`(user_id, trip_id)` in kaskadnim brisanjem, API poti uporabljajo JWT
avtentikacijo, Zod validacijo UUID in ustrezne odzivne oblike, UI pa pokrije
dodajanje, prikaz seznama, odstranjevanje in prazno stanje. Najdena je manjša
vrzel v avtomatiziranih testih glede vrstnega reda priljubljenih in preverjanja
401 pri vseh štirih poteh.

## Skladnost

- ✅ **Podatkovni model in ADR 0015** – `backend/prisma/schema.prisma:159-172`
  definira `Favorite` z `@@unique([userId, tripId])`, indeksi in
  `onDelete: Cascade`; migracija je aditivna.
- ✅ **Dodajanje in duplikat** – `backend/src/routes/favorites.routes.ts:129-178`
  preveri `PUBLISHED`, uporabi `authenticate` in `authorize`, ob `P2002` vrne
  409, uspeh pa 201 z `{ message, data }`.
- ✅ **Seznam in vrstni red** – `backend/src/routes/favorites.routes.ts:39-83`
  filtrira po `req.user.id` in `trip.status = 'PUBLISHED'` ter sortira
  `orderBy: { createdAt: 'desc' }`.
- ✅ **Odstranitev je idempotentna** – `backend/src/routes/favorites.routes.ts:181-204`
  uporabi `deleteMany`, zato ponovna odstranitev ne povzroči napake.
- ✅ **UI in dostopnost** – `frontend/src/components/FavoriteButton.tsx:63-105`
  ima `aria-label` glede na stanje in onemogočen gumb med shranjevanjem;
  `frontend/src/pages/FavoritesPage.tsx` prikaže loading, error, empty state,
  povezavo do podrobnosti in gumb Remove.
- ✅ **Zasebnost** – vse poizvedbe so vezane na `req.user!.id`; adminu sta
  dodajanje/odstranjevanje zavrnjena z 403, gumb pa je zanj skrit.

## Odstopanja

1. **Manjkajoči testi za vrstni red in 401 pri vseh poteh**
   - **Mesto v kodi:** `backend/tests/api.test.ts:603-707`
   - **Zahteva / ADR:** `docs/specs/001-priljubljeni-izleti/spec.md` §3.3
     (vrstni red od najnovejšega do najstarejšega) in §3.6 (neprijavljen
     uporabnik ne more brati ne spreminjati priljubljenih, 401);
     `plan.md` §5 (testi backend: brez žetona → 401).
   - **Predlagani popravek:** v testni blok `favorite trips` dodati:
     - test z dvema priljubljenima izletoma, ki preveri, da je na seznamu prvi
       nazadnje dodani izlet;
     - preverjanje 401 za `GET /api/users/me/favorites`,
       `GET /api/trips/:tripId/favorites/me` in
       `DELETE /api/trips/:tripId/favorites` brez `Authorization` glave
       (obstoječi test preverja 401 samo za `POST`).

## Ni mogoče presoditi

- **Mesto v kodi:** `docs/specs/001-priljubljeni-izleti/tasks.md:35-40`
  - **Manjkajoča / nejasna dokumentacija:** v `tasks.md` sta zadnji nalogi
    (commit/PR in čakanje na zelen CI) še vedno neoznačeni, čeprav je bil PR #5
    združen in CI zelen. Iz repozitorija ni razvidno, ali je bilo to namerno
    opuščeno; to je le dokumentacijska nedoslednost in ne vpliva na vedenje
    aplikacije.
  - **Kaj potrebujemo:** potrditev, ali naj se kontrolni seznam v `tasks.md`
    posodobi ob združitvi PR-ja.
