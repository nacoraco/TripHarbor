# Priljubljeni izleti v ločeni tabeli

- **Status:** Sprejeto
- **Datum:** 2026-12-04
- **Nadomešča:** Ni

## Kontekst in problem

Uporabniška zgodba US-11 zahteva, da uporabnik shrani objavljene izlete med
priljubljene. Razmerje je mnogo-proti-mnogo med uporabniki in izleti, hkrati pa
moramo preprečiti podvojene zapise ter omogočiti hiter seznam po uporabniku.
Odločiti se moramo, kje in kako hraniti to povezavo.

## Obravnavane možnosti

- Ločena tabela `favorites` z unikatno omejitvijo `(user_id, trip_id)`.
- Polje z seznamom ID-jev izletov na uporabniku (npr. JSON/array).
- Ločena tabela brez unikatne omejitve in preverjanje le v aplikaciji.

## Sprejeta odločitev in utemeljitev

Izbrana je ločena tabela `favorites` z relacijami na `User` in `Trip` ter
unikatnim indeksom `(user_id, trip_id)`. Tak model omogoča učinkovito
poizvedbo po uporabniku, referenčno integriteto in atomsko preprečevanje
duplikatov tudi ob sočasnih zahtevah. JSON seznam bi otežil poizvedbe,
indeksiranje in kaskadno brisanje. Preverjanje samo v aplikaciji ne bi bilo
varno ob hkratnih zahtevah.

## Posledice

**Pozitivne:**

- Enostavna in hitra poizvedba seznama priljubljenih z indeksom po `user_id`.
- Baza zagotovi unikatnost in referenčno integriteto.
- Kaskadno brisanje počisti zapise ob brisanju uporabnika ali izleta.

**Negativne:**

- Nova tabela in migracija, ki jo je treba izvesti na vseh okoljih.
- Priljubljeni zapis ostane, če izlet ni več objavljen; seznam ga skrije, zato
  je treba filter `PUBLISHED` ohraniti v poizvedbi.

## Povezave

- [Specifikacija 001 – Priljubljeni izleti](../specs/001-priljubljeni-izleti/spec.md)
- [Tehnični načrt 001](../specs/001-priljubljeni-izleti/plan.md)
- [Prisma ORM](0008-prisma-orm.md)
- [Prisma Migrate](0009-prisma-migrate.md)
