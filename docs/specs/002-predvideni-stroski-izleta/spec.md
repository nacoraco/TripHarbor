# Specifikacija 002 – Predvideni stroški izleta

- **Vir:** US-14 – Predvideni stroški izleta (`docs/05-uporabniske-zgodbe.md`)
- **Status:** Pripravljeno za implementacijo
- **Datum:** 2026-12-07
- **Lastnik:** organizator (ORGANIZER), udeleženec (PARTICIPANT) kot bralec

## 1. Uporabniška zgodba

Kot organizator želim navesti predvidene stroške aktivnosti in skupni proračun
izleta, da udeleženci pred prijavo poznajo okvirne stroške. Kot udeleženec želim
te postavke videti na strani objavljenega izleta.

## 2. Funkcionalne zahteve

- **FR-1:** Organizator lahko doda stroškovno postavko z opisom, zneskom in
  valuto.
- **FR-2:** Vsaka postavka mora imeti valuto; sistem zavrne negativne ali
  neveljavne zneske.
- **FR-3:** Sistem izračuna vsoto postavk po posamezni valuti in jih prikaže kot
  predvidene skupne stroške. Zneskov različnih valut ne sešteva.
- **FR-4:** Organizator lahko postavko uredi ali odstrani; prikazana vsota se
  posodobi.
- **FR-5:** Udeleženec na strani objavljenega izleta vidi postavke in vsote z
  oznako, da gre za oceno in ne za spletno plačilo.
- **FR-6:** Samo lastnik izleta lahko upravlja njegove stroške; drugi
  organizatorji in udeleženci ne morejo dodajati, urejati ali brisati postavk.

## 3. Kriteriji sprejemljivosti

1. Organizator na svojem izletu doda postavko z opisom, pozitivnim zneskom in
   trimestno valuto; strežnik vrne uspeh in postavka je vidna na seznamu.
2. Znesek `0`, negativen znesek, znesek z več kot dvema decimalkama ali
   neveljavna valuta so zavrnjeni s statusom 400.
3. Seznam vrne postavke in vsote po valuti; dve postavki v EUR se seštejeta,
   postavka v USD pa ima ločeno vsoto.
4. Organizator lahko spremeni opis, znesek ali valuto ter odstrani postavko;
   po vsaki spremembi se vsota ponovno izračuna.
5. Udeleženec vidi postavke in vsote na objavljenem izletu, ne more pa jih
   spreminjati (403).
6. Neprijavljen uporabnik lahko bere stroške objavljenega izleta; za neobjavljen
   izlet strežnik vrne 404.
7. Organizator ne more upravljati stroškov izleta drugega organizatorja (403).

## 4. Ne-funkcionalne zahteve

- Denarni zneski se v bazi hranijo kot `Decimal(10,2)`, v API-ju pa kot JSON
  število z največ dvema decimalkama.
- Valuta se normalizira v velike črke in mora ustrezati `^[A-Z]{3}$`.
- API ostane REST/JSON in uporablja obstoječe odzivne oblike.
- UI ima stanja nalaganja, napake, praznega seznama in ločene vsote po valuti.
- Postavke so del podrobnosti izleta in ne zahtevajo ločene strani.

## 5. Izven obsega

- Pretvorba med valutami in tečaji.
- Spletno plačevanje ali rezervacija.
- Skupni proračun, ki bi ga določil udeleženec.
- Zgodovina sprememb posamezne postavke.
