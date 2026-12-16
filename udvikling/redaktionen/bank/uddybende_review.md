# Censur H – uddybende vs. nødvendige ledsætninger (hul 7)

Norm: VIDEN.md §3.3 og DSN, *Komma – basisreglerne*. Regel 4 i DSN's pjece (ældre version, stadig gældende på dette punkt): komma om parentetiske ledsætninger er obligatorisk, fx *Min kusine, der …*. Versionen fra sept. 2025 er ikke hentet direkte.
Sikkerhed: høj for reglen, middel-høj for vurderingen af den enkelte sætning.
Backup før rettelserne: /home/claude/arbejde/censorH/

## Rettelser (godkendt_A/B, kun tekst og forklaring)
- R3-3-03 · "Arrangøren(,) der" → "Arrangøren, der" (festivalens arrangør er entydig, så ledsætningen er uddybende) · forklaringen er rettet
- R3-3-06 · "Forestillingen(,) som" → "Forestillingen, som" (premieren er allerede nævnt, så ledsætningen er uddybende) · forklaringen er rettet
- R3-3-07 · "Den gamle mølle(,) hvor" → "Den mølle(,) hvor" (sætningen kunne læses begge veje; omskrevet, så ledsætningen er entydigt nødvendig) · forklaringen er uændret
- R3-3-09 · "Butikken(,) som" → "Butikken, som" (står efter "den nye butik", så ledsætningen er uddybende) · forklaringen er rettet
- R3-3-10 · "Ræven(,) som" → "Ræven, som" (står efter "en ræv", så ledsætningen er uddybende) · forklaringen er rettet
- R4-3-03 · "Den nye cykelsti(,) der" → "Byens nye cykelsti, der" (sætningen kunne læses begge veje; omskrevet, så ledsætningen er entydigt uddybende) · forklaringen er rettet
- R4-3-07 · "Kampen(,) som" → "Alle kampe(,) som" (sætningen kunne læses begge veje; omskrevet, så ledsætningen er entydigt nødvendig) · forklaringen er uændret
- R4-3-08 · "Mågen(,) der hedder Gert" → "Mågen, der hedder Gert" (står efter "en sur måge", så ledsætningen er uddybende) · forklaringen er rettet
- R4-3-09 · "de nye stole(,) som" → "de nye stole, som" (stolene er entydige, og "blødere" tilføjer information, så ledsætningen er uddybende) · forklaringen er rettet
- R4-3-10 · "Huset(,) som" → "Huset, som" (står efter "i huset", så ledsætningen er uddybende) · forklaringen er rettet

## Gennemgået og godkendt, (,) beholdes (nødvendige/afgrænsende)
- R3-3-01 Cyklen som … · R3-3-05 Hunden der … · R3-3-08 Alle der … · R4-1-03 et avisbud som … · R4-1-09 en pige der … · R4-2-01 de billeder som … · R4-2-03 de unge som … · R4-2-04 en gyserkomedie som …/alle der … · R4-2-05 en fotokonkurrence hvor … · R4-2-07 en hund der … · R4-3-01 Drengen som …/en dusør som … · R4-3-06 Pigen der … · R4-3-08 en ny tegner som … · R5-3-01/02/06/07/08 (ubestemte led og noget der) · R7-2-08, R7-3-10 · R8-3-02, R8-3-09
- Ingen "hvilket"-sætninger i A–D. Godkendt_D indeholder kun vælg-opgaver; facit er korrekt (R10-3-01, R10-3-05).
- Der er ingen uddybende ledsætninger helt uden komma i A–D.

## Til lead: historie/verden
Ingen fund. De eneste (,) foran relativsætninger er nødvendige og skal blive stående:
- historie kapitler[1]/spor[0] (S2-1): "en dør(,) der gik op" (ubestemt, nødvendig) · ingen rettelse
- verden kvarterer[3]/stortekst: "en besked til den(,) der står bag det hele" (determinativt "den", nødvendig) · ingen rettelse
- Øvrige (,) står foran at/om/hvor/hvad/mens/før/end og falder uden for reglen om uddybende ledsætninger.

## Kontrol
valider.py godkendt_*.json: 300 opgaver, 0 fejl · node test/test_motor.js: OK – 3941 tjek
