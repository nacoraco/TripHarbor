# Specifikacija 001 – Priljubljeni izleti

- **Vir:** US-11 – Priljubljeni izleti (`docs/05-uporabniske-zgodbe.md`)
- **Status:** Pripravljeno za implementacijo
- **Datum:** 2026-12-04
- **Lastnik:** udeleženec (PARTICIPANT), organizator (ORGANIZER)

## 1. Uporabniška zgodba

Kot prijavljeni uporabnik želim shraniti zanimive objavljene izlete med
priljubljene in jih pozneje hitro najti, da mi jih ni treba vsakič znova
iskati.

## 2. Funkcionalne zahteve

- **FR-1:** Prijavljen uporabnik lahko na strani objavljenega izleta doda izlet
  med priljubljene.
- **FR-2:** Isti uporabnik ne more istega izleta dodati več kot enkrat.
- **FR-3:** Uporabnik vidi seznam samo svojih priljubljenih izletov.
- **FR-4:** Uporabnik lahko izlet odstrani iz priljubljenih; po odstranitvi ga
  na seznamu ni več.
- **FR-5:** Iz seznama priljubljenih lahko uporabnik odpre podrobnosti izleta.
- **FR-6:** Priljubljeni so lahko samo izleti s statusom `PUBLISHED`; neobjavljeni
  ali odpovedani izleti se ne prikažejo in jih ni mogoče dodati.

## 3. Kriteriji sprejemljivosti

1. Prijavljen uporabnik s statusom `PARTICIPANT` ali `ORGANIZER` lahko doda
   objavljen izlet med priljubljene; strežnik vrne uspeh in zabeleži uporabnika,
   izlet ter čas dodajanja.
2. Če uporabnik poskusi isti izlet dodati drugič, strežnik vrne konflikt (409)
   in ne ustvari podvojenega zapisa.
3. Razdelek »Priljubljeni izleti« prikazuje samo izlete, ki jih je shranil
   trenutni uporabnik, in sicer v vrstnem redu od najnovejšega do najstarejšega.
4. Uporabnik lahko izlet odstrani iz priljubljenih; po odstranitvi ni več
   prikazan na njegovem seznamu, ponovna odstranitev pa ne povzroči napake.
5. Iz seznama priljubljenih lahko uporabnik odpre podrobnosti posameznega
   izleta.
6. Neprijavljen uporabnik ne more brati ne spreminjati priljubljenih (401).
   Uporabnik ne vidi priljubljenih drugih uporabnikov.
7. Neobjavljenega izleta ni mogoče dodati (404), tudi če pozna njegov ID.
8. Če uporabnik izlet že ima med priljubljenimi, stran s podrobnostmi to
   prikaže in ponudi odstranitev.

## 4. Ne-funkcionalne zahteve

- API ostane REST/JSON in uporablja obstoječe odzivne oblike.
- Unikatnost `(user_id, trip_id)` zagotovi baza, ne samo aplikacija.
- Seznam se omeji na trenutnega uporabnika in ne razkriva podatkov drugih.
- UI ima stanja nalaganja, napake in praznega seznama.
- Dostopnost: gumb ima dostopno ime tudi, ko je prikazana samo ikona.

## 5. Izven obsega

- Obvestila o spremembah priljubljenih izletov.
- Razvrščanje ali filtriranje priljubljenih po kategoriji.
- Deljenje seznama priljubljenih z drugimi uporabniki.
- Priljubljeni izleti za administratorje.

## 6. Odprta vprašanja

- Ali naj priljubljeni izlet ostane v bazi, ko ga organizator odpove? Da;
  seznam ga skrije, zapis pa ostane, dokler ga uporabnik ne odstrani.
- Ali lahko organizator doda svoj izlet? Da, omejitev ni smiselna; UI to
  dovoli, ker je izlet objavljen.
