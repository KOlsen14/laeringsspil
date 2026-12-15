# Censur B – R4, R5, R7 (censor B, 15.12.2026)

Kilder: DSN "Komma – basisreglerne" (sept. 2025): startkomma er valgfrit, men der skal bruges samme princip i hele teksten; komma om indskud og tilføjelser (høj sikkerhed). DSN "Store og små bogstaver": titler og stillingsbetegnelser skrives med lille (direktør Jensen), egennavne med stort (høj sikkerhed). Mor/far/mormor som navn: kunne ikke slås op (sproget.dk blev blokeret). Derfor er de usikre steder skrevet om, så kun den sikre form står i teksten.

Alle (,) i R4 er tjekket: alle ledsætninger med indleder er markeret. Infinitiver (om at køre, for at styre, husk at skrive) og sammenligningen (som sin træner) er umarkerede. Der er ingen sætningsknuder.

## Ændringer (11 opgaver: 10 rettet, 1 erstattet)
- R4-3-03 → forklaringen var uforståelig ("foran og med nyt grundled") → skrevet om i et enkelt sprog.
- R4-3-04 → forklaringen var kluntet og svær at læse → skrevet om.
- R4-3-06 → forklaringen brugte fagtermen "udsagnsled" → "er ikke en ledsætning".
- R5-1-02 → logisk fejl: "Bland det hele" omfattede "en stor gryde" → "knust is".
- R5-3-08 → TO løsninger: "Torben, vores nye nabo graver …" (tiltale) var også korrekt tegnsat → **erstattet**: "Vores nye nabo, en tavs mand med en rusten skovl, graver …"
- R7-1-06 → "Mega flot" er usikkert efter RO (forled skrives normalt sammen) → "Sikke et flot billede!"
- R7-1-07 → "Kys fra mor": usikkert, om mor som navn kan få stort → "Kys fra din mor." Forklaringen er tilpasset.
- R7-3-01 → "men far kan" (samme usikkerhed som R7-1-07) → "men min far kan".
- R7-3-03 → "hos mormor" (samme usikkerhed som R7-1-07) → "hos min mormor".
- R7-3-08 → "nytårsferien" findes ikke som almindelig skoleferie → "juleferien".
- R7-3-09 → højtiden stod først i sætningen, så lille-højtid blev ikke trænet (samme fælde som i R7-3-03) → "Jeg fejrer nytårsaften hos Victor …". Forklaringen er tilpasset.

## Godkendt uændret: 79 af 90
Validering: `python3 ../tools/valider.py godkendt_B.json` gav 90 opgaver og 0 fejl.

## Rettelse efter lead-review: påkrævet komma i R4 (15.12.2026)
Problem: R4-1-01 til R4-2-10 og R4-3-05 havde KUN valgfrie (,). En tom besvarelse blev derfor godkendt, og låsen kunne omgås. Samme hul fandtes i historiesporene S2-3 og S2-4.
Løsning: Hver tekst har nu mindst ét PÅKRÆVET komma og stadig mindst ét (,). Det påkrævede komma er enten et slutkomma efter en ledsætning, der står først (VIDEN §3.2), eller et komma foran og/men/for med en ny hel sætning (VIDEN §3.1). Id, bane, niveau og verden er de samme. Teksten, forklaringen og delreglen er opdateret.

- Slutkomma: R4-1-02, 1-03, 1-04, 1-05, 1-06, 1-07, 1-09, 1-10, 2-02, 2-03, 2-05, 2-07, 2-09, 2-10, 3-05.
- Komma foran og/men/for: R4-1-01 (og), 1-08 (for), 2-01 (og), 2-04 (men), 2-06 (for), 2-08 (og).
- historie.json: S2-3 → "Det finder stavefejl, men det forstår ikke(,) hvor …" (komma foran men). S2-4 → "Da den gamle korrekturlæser stoppede, afleverede hun …" (slutkomma). Indholdet er det samme, og spørgsmål, svar og facit er uændrede.
- Undgået: ledsætning uden indleder ("første gang hun prøvede" → "Da hun prøvede første gang"). Jeg har heller ikke brugt *og* efter en ledsætning, hvor det er uklart, om *og* hører til ledsætningen.

Validering: `python3 ../tools/valider.py godkendt_B.json` gav 90 opgaver og 0 fejl. Kontrolscript: alle 30 R4-opgaver og alle R4-spor har nu ≥1 påkrævet komma og ≥1 (,).

## Censur af R4-omskrivningen (censor R4, 15.12.2026)
Kilde: DSN "Komma – basisreglerne" (sept. 2025): komma foran og/men/eller/for/så mellem helsætninger og komma efter en ledsætning, der står først, er obligatoriske. Startkomma er valgfrit, men konsekvent. Sikkerhed: høj.
Tjekket: R4-1-01 til R4-2-10, R4-3-05 og historie.json S2-3 og S2-4.
- Alle påkrævede kommaer er reelt obligatoriske. Foran og/men/for står der altid et nyt grundled (et gentaget "han"/"man"/"det" eller et nyt navneord). Ledsætninger med indleder står først.
- Alle mulige startkommaer er markeret (,), også den indlejrede ledsætning i R4-2-07 (hvis … (,) hvor) og R4-3-05 (at … (,) mens). Ingen ledsætning med (,) står midt i en helsætning, der fortsætter. Det ville have krævet et slutkomma i begge systemer. Der er ingen sætningsknuder, og infinitiver er umarkerede.
- S2-4: "kiggede … og sukkede" har fælles grundled og skal derfor stå uden komma. Det er korrekt.
- R4-3-05 → forklaringen var sand, men forklarede ikke delreglen (indirekte spørgsmål) → "Om vi har glemt nyhederne er et indirekte spørgsmål: en ledsætning uden spørgsmålstegn. Ledsætningen først skal have komma efter. Startkomma er valgfrit, men konsekvent."
Godkendt uændret: 20 af 21 R4-opgaver og begge spor. Validering: `python3 valider.py ../bank/godkendt_B.json` gav 90 opgaver og 0 fejl.
