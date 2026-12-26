# Bøjet sandhed – varulvespil om bøjning (8. klasse, beta)

Seks hætteklædte vidner, fem nætter, én ulv. **Bøjningen er beviset:** "bægeret" i stedet for "et bæger" røber, at vidnet ved for meget.

## Filer (`bojet-sandhed/`, ingen byggetrin)
| Fil | Hvad |
|---|---|
| `sag.js` | Alt indhold: figurer, typer af spor, fem nætter à seks udsagn, segl-opgaver (40) og ulverollens 15 spørgsmål. |
| `motor.js` | Reglerne uden skærm og net (kan testes med node). |
| `rum.js` | Borgrummet i SVG, figurer, måne, lys og lyd (Web Audio, ingen lydfiler). |
| `bord3d.js` | Rummet i 3D (Three.js 0.160): rundt bord, set fra ens egen plads. Spillet kalder `Bord3D.opdater({nat, fase, plads, taler, fokus, …})`; resten er bevægelse. Navneskiltene er rigtige knapper (`data-skilt`), der følger figurerne. Kan 3D ikke køre, bruges den flade tegning i `rum.js`. |
| `spil.js` | Vært, klient og skærm. Alene-spillet er samme kode med én spiller og uden net. |
| `../jeopardy/sikker.js` | Signering og kryptering (genbrugt). |

## Sådan hænger en sag sammen
- Hvert udsagn er skrevet `{ren|røbende}`. Ulven vælges tilfældigt, så alle seks figurer skal kunne være ulven.
- `nySag()` i motor.js trækker sagen: Ulven røber sig tre tilfældige nætter. Uskyldige bruger også røbende former, men de bliver opklaret senere (feltet `fri`). Før dommen er kun ulvens spor og forfalskningerne åbne.
- Forræderen ændrer én form pr. nat: gør en uskyldig mistænkelig eller skjuler ulvens spor (højst én gang).
- Undersøgelse koster et lys (højst fire) og viser originalen. I gruppen skal en anden spiller sige ja.
- Fra nat 2 har mindst én figur et ældre slags spor (feltet `type` på udsagnet), så eleverne ikke bare vælger nattens nye.
- Point: beviser 45, ulven 15, forræder/forfalskning 15, sprog 20, lys 5.

## Gruppespil
2–5 elever. Den, der opretter, er vært i sin egen browser. Kanal `bojet-KODE` (signeret fælles tilstand + krypterede private beskeder) og `bojet-KODE-ind` (krypteret til værten). Private beskeder fyldes op til samme længde, så rollen ikke kan aflæses på trafikken. Kun Realtime broadcast, ingen database. En elev, der har lukket fanen, får sin plads igen med samme kaldenavn efter ca. 20 sek. Fra tre spillere er en elev forræder; ellers er computeren det.
Kendt begrænsning: Værten kan med konsollen se hemmelighederne i sin egen browser.

## Rummet og øjnene
- Seks vidner sidder mod nord, de op til fem elever mod syd. Hver elev ER en person (`PERSONER` i sag.js) med fast plads og egen vinkel. I ulverollen sidder man på Smedens plads.
- Blikket følger det, der sker: vinduet ved hylet, Abbeden, der går rundt med breve, den, der taler, lys, der pustes ud, og den, en anden mistænker. Eleven kan selv se sig om med mus, træk eller piletaster.
- **Kropssprog må aldrig røbe noget.** Alle bevægelser er tilfældige eller følger det, alle ved.
- Langsomme computere: færre detaljer → enkel grafik af sig selv. Knappen "Grafik" på forsiden skifter. `?grafik=enkel` tvinger den flade, `?stop3d` tegner kun, når testen beder om det.

## Test
- `THREE=<three.module.min.js> node test/skud3d.js /tmp/skud3d [bredde højde]` (3D-billeder, også fem spillere) og `node test/test_langsom.js` (skift til enkel grafik)
- `node test/test_motor.js`
- `NODE_PATH=/opt/npm-tools/node_modules node test/test_gruppe.js` (fire faner, genindlæsning, spiller der går, uenig dom)
- `NODE_PATH=/opt/npm-tools/node_modules node test/test_rigtig_server.js` (vært + 2 elever mod den rigtige server; `LIVE=1` = den udgivne side). Kør før hver udgivelse, der ændrer gruppespillet.
- `NODE_PATH=/opt/npm-tools/node_modules node test/skud.js /tmp/skud` (alene-spillet + skærmbilleder)

## Ny sag
Kopiér strukturen i `NAETTER`. Tjek begge former mod "ved"-listen: Den rene form skal være uskyldig, og den røbende må kun røbe én ting. Lad en separat censor gennemgå alle udsagn.
