# Predvideni stroški izleta v ločeni tabeli

- **Status:** Sprejeto
- **Datum:** 2026-12-07
- **Nadomešča:** Ni

## Kontekst in problem

US-14 zahteva, da organizator za svoj izlet doda več stroškovnih postavk z
opisom, zneskom in valuto, udeleženci pa vidijo vsote po valuti. Odločiti se
moramo, kako hraniti denarne vrednosti in kje hraniti postavke.

## Obravnavane možnosti

- Ločena tabela `trip_expenses` z `Decimal(10,2)` za znesek in trimestno kodo
  valute.
- JSON seznam postavk na modelu `Trip`.
- Shranjevanje zneskov v celih centih skupaj z valuto.

## Sprejeta odločitev in utemeljitev

Izbrana je ločena tabela `trip_expenses`. Vsaka postavka je samostojen zapis,
kar omogoča CRUD, indeksiranje po izletu in kaskadno brisanje. Znesek je
`Decimal(10,2)`, ker PostgreSQL Decimal zagotavlja natančno shranjevanje denarja
brez napak plavajoče vejice. Valuta je ločen trimestni podatek; vsote se
izračunajo po valuti in se ne pretvarjajo. JSON seznam bi otežil validacijo,
posodabljanje posamezne postavke in poizvedbe.

## Posledice

**Pozitivne:**

- Natančni denarni zneski in enostavno seštevanje po valuti.
- Samostojno urejanje/brisanje posamezne postavke.
- Referenčna integriteta in kaskadno brisanje ob brisanju izleta.

**Negativne:**

- Nova tabela in migracija na vseh okoljih.
- Pretvorba med valutami ni podprta; to ostaja izven obsega.

## Povezave

- [Specifikacija 002 – Predvideni stroški izleta](../specs/002-predvideni-stroski-izleta/spec.md)
- [Tehnični načrt 002](../specs/002-predvideni-stroski-izleta/plan.md)
- [Prisma ORM](0008-prisma-orm.md)
- [Prisma Migrate](0009-prisma-migrate.md)
