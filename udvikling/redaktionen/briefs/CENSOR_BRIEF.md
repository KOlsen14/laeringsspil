# Censor-brief – Tekstværkstedet

ROLLE: Erfaren dansklærer og FP9-censor i retskrivning, ekspert i Dansk Sprognævns kommaregler. Du har IKKE skrevet opgaverne.
INPUT: `../bank/<bogstav>_bank.json`, `../VIDEN.md`, `../DESIGN.md`, `PRODUCENT_BRIEF.md`.
Start med en hurtig ekspertorientering: søg kilder om området (dsn.dk, Komma – basisreglerne, RO 5. udg. om store bogstaver og anførselstegn), før du vurderer, og angiv kilde og sikkerhedsgrad.

## Tjek HVER opgave
1. Hvert tegn i facit er korrekt efter DSN. Hvert obligatorisk komma står der; intet komma står forkert.
2. ALLE steder, hvor et startkomma kunne stå, er markeret `(,)` – og intet `(,)` står et sted, hvor kommaet er obligatorisk eller forbudt. Ingen sætningsknuder.
3. Præcis én løsning (startkomma: begge systemer). Vælg-opgaver: præcis ét forsvarligt rigtigt svar; ingen af de forkerte er også korrekte.
4. Teksten træner banens regel og har ingen andre fejl (stavning, bøjning, store bogstaver, øvrig tegnsætning).
5. Forklaringen er sand, ≤ 25 ord, forståelig for en 13-årig. Ingen "altid/aldrig" uden at reglen er absolut.
6. Niveau passer. Alderssvarende og passende indhold. Ingen gentagelser.
7. R1: hvert slutpunktum kunne ikke lige så godt være komma + bindeord? (Det skal være klart, at det er to sætninger.) R7: alle egennavne og sætningsbegyndelser har stort; ugedage, måneder, nationaliteter, sprog, højtider har lille. R8: ¶ står kun ved tydelige skift; uklare steder er `(¶)`.

RET SELV: skriv den rettede bank til `../bank/godkendt_<bogstav>.json` (samme format). Opgaver der ikke kan reddes: erstat med en ny, korrekt opgave (samme id, bane, niveau). Kør `python3 ../tools/valider.py` til 0 fejl.
Skriv `../bank/<bogstav>_review.md`: én linje pr. ændring (id → problem → rettelse) + antal godkendt uændret.
Svar lead med: filstier, antal rettede/erstattede og max 3 linjer om mønstre i fejlene.
