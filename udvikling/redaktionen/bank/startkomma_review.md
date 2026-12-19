# Startkomma-review (19.12.2026)

Norm: startkomma kræves i spillet (Kims beslutning 19.12.2026). DSN tillader begge systemer (Komma – basisreglerne, sept. 2025: "valgfrit … samme princip i hele sin tekst"; sikkerhed høj). Backup af alle filer før ændring: `/home/claude/arbejde/startkomma/`.

## Antal erstatninger

| Fil | `(,)` → `,` | Omskrevne tekster |
|---|---|---|
| godkendt_A.json | 17 | 16 |
| godkendt_B.json | 66 | 38 |
| godkendt_C.json | 31 | 0 |
| godkendt_D.json | 0 | 2 |
| historie.json | 9 | 3 |
| verden.json | 8 | 4 |
| holdmissioner.json | 19 | 13 |
| **I alt** | **150** | **76** |

## Censurtjek

- Alle 150 tidligere `(,)`-steder gennemgået: ingen sætningsknuder, ingen ledsætninger uden indleder. Alle bliver korrekte med startkomma.
- Tvivlstilfælde, vurderet korrekte efter DSN's startkommaregler: komma efter forholdsord (*ingen anelse om, hvad* – C R8-2-06; *finde ud af, hvem* – B R4-2-09), sammensat indleder (*en trailer, uden at jeg* – C R8-2-09; *så længe* – B R4-2-10), sammenligning (*tættere på dig, end du tror* – verden K5 forside; nævnt i rundeforklaringen).
- Søgt efter ledsætninger UDEN komma og uden `(,)` i alle tekster/svar/facit (som ville blive forkerte facit under den nye norm): ingen fundet. Tre forklaringer manglede selv startkomma og er rettet (A R2-3-06, R3-1-06, R3-3-04).
- R4: alle 30 opgaver har mindst ét startkomma (valider.py kontrollerer nu det).
- R1-tekster indeholder ingen ledsætninger, der ville kræve komma.
- Delregel-id'er (fx `slutkomma+startkomma`, `startkomma-at+slutkomma`) er bevaret uændret – de er nøgler, ikke elevtekst.
- `godkendt_C` R8-2-02 "Det første skift er valgfrit" handler om afsnit og er ikke ændret.

## Ændrede forklaringer

**godkendt_A.json · R2-3-07 · forklaring**
- Før: Komma foran men og for, der starter helsætninger. Komma foran at er valgfrit, men vær konsekvent.
- Nu: Komma foran men og for, der starter helsætninger. Sæt også komma foran at (startkomma). Det gør vi hver gang i spillet.

**godkendt_A.json · R2-3-06 · forklaring**
- Før: Tjek om der er nyt grundled efter og. Mangler det, er det én sætning uden komma.
- Nu: Tjek, om der er nyt grundled efter og. Mangler det, er det én sætning uden komma.

**godkendt_A.json · R3-1-06 · forklaring**
- Før: Ledsætningen med mens er lang. Find hvor den slutter, og sæt komma der.
- Nu: Ledsætningen med mens er lang. Find, hvor den slutter, og sæt komma der.

**godkendt_A.json · R3-1-08 · forklaring**
- Før: Komma efter ledsætningen først i perioden. Komma foran at er valgfrit.
- Nu: Komma efter ledsætningen først i perioden. Sæt også komma foran at (startkomma).

**godkendt_A.json · R3-2-03 · forklaring**
- Før: Komma efter ledsætninger, der står først. Kommaet foran at er valgfrit.
- Nu: Komma efter ledsætninger, der står først. Sæt også komma foran at (startkomma).

**godkendt_A.json · R3-2-07 · forklaring**
- Før: Komma efter ledsætninger først i perioden. Komma foran at er valgfrit, men vær konsekvent.
- Nu: Komma efter ledsætninger først i perioden. Sæt også komma foran at (startkomma).

**godkendt_A.json · R3-2-08 · forklaring**
- Før: Komma efter ledsætning først. Står ledsætningen sidst, er kommaet foran valgfrit.
- Nu: Komma efter ledsætning først. Står ledsætningen sidst, sætter du komma foran den (startkomma).

**godkendt_A.json · R3-2-09 · forklaring**
- Før: Sæt komma efter ledsætningerne, der står først. Komma foran at er valgfrit.
- Nu: Sæt komma efter ledsætningerne, der står først. Sæt også komma foran at (startkomma).

**godkendt_A.json · R3-3-01 · forklaring**
- Før: En indskudt ledsætning skal have komma efter sig. Komma foran den er valgfrit.
- Nu: En indskudt ledsætning får komma på begge sider: foran (startkomma) og efter. Sæt også komma foran at.

**godkendt_A.json · R3-3-02 · forklaring**
- Før: En ledsætning med at kan også stå først. Så skal der komma efter den.
- Nu: En ledsætning med at kan også stå først. Så skal der komma efter den. Sæt også komma foran at (startkomma).

**godkendt_A.json · R3-3-03 · forklaring**
- Før: Ledsætninger først og indskudte skal afsluttes med komma. Der uddyber arrangøren og skal have komma foran. Foran hvis er det valgfrit.
- Nu: Ledsætninger først og indskudte skal afsluttes med komma. Der uddyber arrangøren og skal have komma foran. Sæt også startkomma foran hvis.

**godkendt_A.json · R3-3-04 · forklaring**
- Før: Find hvor hele ledsætningen slutter, også når den rummer en ledsætning mere. Sæt komma der.
- Nu: Find, hvor hele ledsætningen slutter, også når den rummer en ledsætning mere. Sæt komma der og foran hvad (startkomma).

**godkendt_A.json · R3-3-05 · forklaring**
- Før: Komma efter den indskudte ledsætning og efter ledsætningen først. Komma foran er valgfrit.
- Nu: Komma efter den indskudte ledsætning og efter ledsætningen først. Sæt også komma foran ledsætningerne (startkomma).

**godkendt_A.json · R3-3-07 · forklaring**
- Før: En indskudt ledsætning med hvor skal have komma efter sig. Det samme gælder en ledsætning først.
- Nu: En indskudt ledsætning med hvor får komma på begge sider. En ledsætning først skal have komma efter sig.

**godkendt_A.json · R3-3-08 · forklaring**
- Før: Står ledsætningen sidst, er kommaet valgfrit. Står den først eller indskudt, skal der komma efter.
- Nu: Står ledsætningen sidst, sætter du komma foran den (startkomma). Står den først eller indskudt, skal der også komma efter.

**godkendt_A.json · R3-3-09 · forklaring**
- Før: Ledsætningen med hvad står først og skal have komma efter. Som-sætningen uddyber butikken og får komma på begge sider.
- Nu: Ledsætningen med hvad står først og skal have komma efter. Som-sætningen får komma på begge sider. Sæt også komma foran at.

**godkendt_B.json · R4-1-01 · forklaring**
- Før: Komma foran og med en ny sætning er påkrævet. Foran at er kommaet valgfrit, men vælg samme system begge steder.
- Nu: Komma foran og med en ny sætning er påkrævet. Sæt også komma foran at begge steder (startkomma).

**godkendt_B.json · R4-1-02 · forklaring**
- Før: Står ledsætningen først, skal der komma efter den. Foran fordi er kommaet valgfrit.
- Nu: Står ledsætningen først, skal der komma efter den. Står den sidst, sætter du komma foran fordi (startkomma).

**godkendt_B.json · R4-1-03 · forklaring**
- Før: Komma efter en ledsætning, der står først, er påkrævet. Komma foran som er valgfrit.
- Nu: Komma efter en ledsætning, der står først, er påkrævet. Sæt også komma foran som (startkomma).

**godkendt_B.json · R4-1-04 · forklaring**
- Før: Ledsætningen først i en sætning skal have komma efter sig. Komma foran at er valgfrit.
- Nu: Ledsætningen først i en sætning skal have komma efter sig. Sæt også komma foran at (startkomma).

**godkendt_B.json · R4-1-05 · forklaring**
- Før: Komma efter ledsætningen, der står først, er påkrævet. Komma foran at er valgfrit.
- Nu: Komma efter ledsætningen, der står først, er påkrævet. Sæt også komma foran at (startkomma).

**godkendt_B.json · R4-1-06 · forklaring**
- Før: Står ledsætningen først, skal der komma efter den. Komma foran mens er valgfrit.
- Nu: Står ledsætningen først, skal der komma efter den. Sæt også komma foran mens (startkomma).

**godkendt_B.json · R4-1-07 · forklaring**
- Før: Ledsætningen med selvom står først og skal have komma efter sig. Foran at er kommaet valgfrit.
- Nu: Ledsætningen med selvom står først og skal have komma efter sig. Sæt også komma foran at (startkomma).

**godkendt_B.json · R4-1-08 · forklaring**
- Før: Komma foran for med en ny hel sætning er påkrævet. Komma foran at er valgfrit.
- Nu: Komma foran for med en ny hel sætning er påkrævet. Sæt også komma foran at (startkomma).

**godkendt_B.json · R4-1-09 · forklaring**
- Før: Ledsætningen først i sidste sætning skal have komma efter. Komma foran der og hvordan er valgfrit, men konsekvent.
- Nu: Ledsætningen først i sidste sætning skal have komma efter. Sæt også komma foran der og hvordan (startkomma).

**godkendt_B.json · R4-1-10 · forklaring**
- Før: Komma efter en ledsætning, der står først, er påkrævet. Komma foran fordi er valgfrit.
- Nu: Komma efter en ledsætning, der står først, er påkrævet. Sæt også komma foran fordi (startkomma).

**godkendt_B.json · R4-2-01 · forklaring**
- Før: Komma foran og med en ny hel sætning er påkrævet. Komma foran om og som er valgfrit, men konsekvent.
- Nu: Komma foran og med en ny hel sætning er påkrævet. Sæt også komma foran om og som (startkomma).

**godkendt_B.json · R4-2-02 · forklaring**
- Før: Ledsætningen først i en sætning skal have komma efter. Komma foran de andre ledsætninger er valgfrit, men konsekvent.
- Nu: Ledsætningen først i en sætning skal have komma efter. Sæt også komma foran de andre ledsætninger (startkomma).

**godkendt_B.json · R4-2-03 · forklaring**
- Før: Komma efter ledsætningen, der står først, er påkrævet. Foran at og som er kommaet valgfrit, men konsekvent.
- Nu: Komma efter ledsætningen, der står først, er påkrævet. Sæt også komma foran at og som (startkomma).

**godkendt_B.json · R4-2-04 · forklaring**
- Før: Komma foran men med en ny hel sætning er påkrævet. Komma foran som og der er valgfrit, men konsekvent.
- Nu: Komma foran men med en ny hel sætning er påkrævet. Sæt også komma foran som og der (startkomma).

**godkendt_B.json · R4-2-05 · forklaring**
- Før: Ledsætningen med hvis står først og skal have komma efter. Husk at skrive er ingen ledsætning. Startkomma er valgfrit.
- Nu: Ledsætningen med hvis står først og skal have komma efter. Husk at skrive er ingen ledsætning. Sæt startkomma foran hvor.

**godkendt_B.json · R4-2-06 · forklaring**
- Før: Komma foran for med en ny hel sætning er påkrævet. Komma foran at og når er valgfrit, men konsekvent.
- Nu: Komma foran for med en ny hel sætning er påkrævet. Sæt også komma foran at og når (startkomma).

**godkendt_B.json · R4-2-07 · forklaring**
- Før: Ledsætningen først i en sætning skal have komma efter. Startkomma er valgfrit, men brug samme system i hele efterlysningen.
- Nu: Ledsætningen først i en sætning skal have komma efter. Sæt også komma foran der, hvis og hvor (startkomma).

**godkendt_B.json · R4-2-08 · forklaring**
- Før: Komma foran og med en ny hel sætning er påkrævet. Der inde i ledsætningen får intet komma. Startkomma er valgfrit.
- Nu: Komma foran og med en ny hel sætning er påkrævet. Der inde i ledsætningen får intet komma. Sæt startkomma foran hvor og at.

**godkendt_B.json · R4-2-09 · forklaring**
- Før: Ledsætningen med da står først og skal have komma efter. Komma foran at og hvem er valgfrit, men konsekvent.
- Nu: Ledsætningen med da står først og skal have komma efter. Sæt også komma foran at og hvem (startkomma).

**godkendt_B.json · R4-2-10 · forklaring**
- Før: Ledsætningen først i en sætning skal have komma efter. Komma foran mens og så længe er valgfrit, men konsekvent.
- Nu: Ledsætningen først i en sætning skal have komma efter. Sæt også komma foran mens og så længe (startkomma).

**godkendt_B.json · R4-3-01 · forklaring**
- Før: Indskudt ledsætning: komma foran er valgfrit, men komma efter er påkrævet. Hold samme system.
- Nu: Indskudt ledsætning får komma på begge sider: foran (startkomma) og efter. Sæt også komma foran den sidste som.

**godkendt_B.json · R4-3-02 · forklaring**
- Før: Ledsætning først kræver komma efter. Foran at-sætningen er kommaet valgfrit. For at styre er ingen ledsætning.
- Nu: Ledsætning først kræver komma efter. Sæt også komma foran at-sætningen (startkomma). For at styre er ingen ledsætning.

**godkendt_B.json · R4-3-03 · forklaring**
- Før: Der-sætningen uddyber cykelstien og får komma på begge sider. Foran og med ny sætning skal der komma. Foran at er kommaet valgfrit.
- Nu: Der-sætningen uddyber cykelstien og får komma på begge sider. Foran og med ny sætning skal der komma. Sæt også komma foran at.

**godkendt_B.json · R4-3-04 · forklaring**
- Før: Ledsætningen først skal have komma efter. Foran men med en ny sætning skal der også komma. Kun ét komma er valgfrit.
- Nu: Ledsætningen først skal have komma efter. Foran men med en ny sætning skal der også komma. Sæt startkomma foran hvis.

**godkendt_B.json · R4-3-05 · forklaring**
- Før: "Om vi har glemt nyhederne" er et indirekte spørgsmål uden spørgsmålstegn. Ledsætningen står først og skal have komma efter. Startkomma er valgfrit, men konsekvent.
- Nu: "Om vi har glemt nyhederne" er et indirekte spørgsmål uden spørgsmålstegn. Ledsætningen med når skal have komma efter. Sæt startkomma foran om, at og mens.

**godkendt_B.json · R4-3-06 · forklaring**
- Før: Som sin træner er ikke en ledsætning og får intet komma. Indskuddet skal lukkes med komma. Startkommaer er valgfrie.
- Nu: Som sin træner er ikke en ledsætning og får intet komma. Indskuddet får komma på begge sider. Sæt startkomma foran om.

**godkendt_B.json · R4-3-07 · forklaring**
- Før: Komma efter en ledsætning er påkrævet, når sætningen fortsætter. Komma foran indskuddet er valgfrit.
- Nu: Komma efter en ledsætning er påkrævet, når sætningen fortsætter. Indskuddet med som får komma på begge sider (startkomma foran).

**godkendt_B.json · R4-3-08 · forklaring**
- Før: Der-sætningen uddyber mågen og får komma på begge sider. Foran som og at er kommaet valgfrit, men konsekvent.
- Nu: Der-sætningen uddyber mågen og får komma på begge sider. Sæt også komma foran som og at (startkomma).

**godkendt_B.json · R4-3-09 · forklaring**
- Før: Efter at-ledsætningen først skal der komma. Som-sætningen uddyber stolene og skal have komma. Foran at er kommaet valgfrit.
- Nu: Efter at-ledsætningen først skal der komma. Som-sætningen uddyber stolene og skal have komma. Sæt også komma foran at (startkomma).

**godkendt_B.json · R4-3-10 · forklaring**
- Før: Ledsætningen først kræver komma efter. Som-sætningen uddyber huset og får komma på begge sider. Foran at er kommaet valgfrit.
- Nu: Ledsætningen først kræver komma efter. Som-sætningen uddyber huset og får komma på begge sider. Sæt også komma foran at (startkomma).

**godkendt_B.json · R5-2-07 · forklaring**
- Før: Tiltale og opremsning kræver komma. Komma foran at-sætningen er valgfrit.
- Nu: Tiltale og opremsning kræver komma. Sæt også komma foran at-sætningen (startkomma).

**godkendt_B.json · R5-3-01 · forklaring**
- Før: Tiltale midt i sætningen får komma på begge sider. Komma foran som er valgfrit.
- Nu: Tiltale midt i sætningen får komma på begge sider. Sæt også komma foran som (startkomma).

**godkendt_B.json · R5-3-02 · forklaring**
- Før: En tilføjelse sidst i sætningen får kun komma foran. Komma foran der er valgfrit.
- Nu: En tilføjelse sidst i sætningen får kun komma foran. Sæt også komma foran der (startkomma).

**godkendt_B.json · R5-3-03 · forklaring**
- Før: Tiltale sidst i et spørgsmål skilles med komma. Svarord og opremsning kræver også komma.
- Nu: Tiltale sidst i et spørgsmål skilles med komma. Svarord og opremsning kræver også komma. Sæt startkomma foran hvad.

**godkendt_B.json · R5-3-05 · forklaring**
- Før: Tilføjelsen om skurken skal have komma på begge sider. Komma foran hvorfor er valgfrit.
- Nu: Tilføjelsen om skurken skal have komma på begge sider. Sæt også komma foran hvorfor (startkomma).

**godkendt_B.json · R5-3-06 · forklaring**
- Før: Tiltalen står midt i sætningen og får komma på begge sider. Komma foran der er valgfrit.
- Nu: Tiltalen står midt i sætningen og får komma på begge sider. Sæt også komma foran der (startkomma).

**godkendt_B.json · R5-3-07 · forklaring**
- Før: Opremsning og udråbsord kræver komma. Komma foran som er valgfrit.
- Nu: Opremsning og udråbsord kræver komma. Sæt også komma foran som (startkomma).

**godkendt_B.json · R5-3-08 · forklaring**
- Før: Tilføjelsen om naboen står midt i sætningen og får komma på begge sider. Komma foran der er valgfrit.
- Nu: Tilføjelsen om naboen står midt i sætningen og får komma på begge sider. Sæt også komma foran der (startkomma).

**godkendt_D.json · R10-2-01 · forklaring**
- Før: Sætningen fortæller om et spørgsmål, men stiller det ikke selv. Derfor slutter den med punktum. Kommaet foran om er valgfrit.
- Nu: Sætningen fortæller om et spørgsmål, men stiller det ikke selv. Derfor slutter den med punktum. Foran om står startkomma.

**godkendt_D.json · R10-3-05 · forklaring**
- Før: Hele sætningen begynder med ved du og spørger lytterne. Derfor slutter den med spørgsmålstegn. Kommaet foran hvem er valgfrit.
- Nu: Hele sætningen begynder med ved du og spørger lytterne. Derfor slutter den med spørgsmålstegn. Foran hvem står startkomma.

**historie.json · S2-1 · forklaring**
- Før: Nattevagtens rapport har to perioder, der begynder med en ledsætning. Sæt komma efter ledsætningen.
- Nu: Nattevagtens rapport har to perioder, der begynder med en ledsætning. Sæt komma efter ledsætningen. Sæt også komma foran der (startkomma).

**historie.json · S2-3 · forklaring**
- Før: Komma foran men med en ny hel sætning er påkrævet. Komma foran at, før og hvor er valgfrit, men konsekvent.
- Nu: Komma foran men med en ny hel sætning er påkrævet. Sæt også komma foran at, før og hvor (startkomma).

**historie.json · S2-4 · forklaring**
- Før: Ledsætningen med da står først og skal have komma efter. Komma foran at er valgfrit.
- Nu: Ledsætningen med da står først og skal have komma efter. Sæt også komma foran at (startkomma).

**verden.json · K2-4 · foer**
- Før: På reolen i arkivet hænger en seddel om lån af gamle aviser. Vælg et system for startkomma.
- Nu: På reolen i arkivet hænger en seddel om lån af gamle aviser. Husk startkomma foran hver ledsætning.

**verden.json · kvarterer/1/stortekst · intro**
- Før: Her er morgenens forside, trykt uden et eneste komma. Ret den i én runde: komma efter ledsætningen – og vælg selv system for startkomma foran at.
- Nu: Her er morgenens forside, trykt uden et eneste komma. Ret den i én runde: komma efter ledsætningen – og startkomma foran at.

**verden.json · kvarterer/1/stortekst/forklaringer · R3**
- Før: Står en ledsætning først, sættes komma, hvor helsætningen fortsætter (da, selvom, hvis, når, mens). Komma foran at er valgfrit: vælg med eller uden startkomma, og hold samme system på hele forsiden.
- Nu: Står en ledsætning først, sættes komma, hvor helsætningen fortsætter (da, selvom, hvis, når, mens). Sæt også komma foran at (startkomma) hver gang.

**verden.json · kvarterer/4/stortekst/forklaringer · R2**
- Før: Komma foran og og men mellem to hele sætninger. Komma efter en ledsætning, der står først. Startkomma er valgfrit.
- Nu: Komma foran og og men mellem to hele sætninger. Komma efter en ledsætning, der står først. Sæt også startkomma, fx foran hvad og end.

**holdmissioner.json · 0/dele/1 · forklaring**
- Før: To helsætninger er bundet sammen med men. Så skal der komma foran bindeordet.
- Nu: To helsætninger er bundet sammen med men. Så skal der komma foran bindeordet. Sæt også komma foran at (startkomma).

**holdmissioner.json · 3/dele/3 · forklaring**
- Før: Men binder to helsætninger. Komma foran da er valgfrit.
- Nu: Men binder to helsætninger. Sæt også komma foran da (startkomma).

**holdmissioner.json · 4/dele/2 · forklaring**
- Før: Vælg dit startkomma-system. Kommaet efter ledsætningen med da skal sættes uanset system.
- Nu: Sæt komma foran at (startkomma). Kommaet efter ledsætningen med da skal også sættes.

**holdmissioner.json · 5/dele/1 · forklaring**
- Før: Vælg dit startkomma-system og hold det. Efter ledsætningen med hvis skal der komma.
- Nu: Sæt komma foran at og der (startkomma). Efter ledsætningen med hvis skal der komma.

**holdmissioner.json · 6/dele/2 · forklaring**
- Før: Sæt komma efter en ledsætning, når helsætningen fortsætter. Komma foran hvor er valgfrit.
- Nu: Sæt komma efter en ledsætning, når helsætningen fortsætter. Den indskudte ledsætning med hvor får komma på begge sider.

**holdmissioner.json · 7/dele/0 · forklaring**
- Før: Vælg dit startkomma-system. Efter ledsætningen med fordi skal der komma.
- Nu: Sæt komma foran at (startkomma). Efter ledsætningen med fordi skal der komma.

**holdmissioner.json · 7/dele/2 · forklaring**
- Før: Komma efter ledsætningen med når. Komma foran hvor er valgfrit.
- Nu: Komma efter ledsætningen med når. Sæt også komma foran hvor (startkomma).

**holdmissioner.json · 7/dele/3 · forklaring**
- Før: Vælg dit startkomma-system. Når ledsætningen slutter, skal der komma.
- Nu: Den indskudte ledsætning med der får komma på begge sider: foran (startkomma) og efter.

**holdmissioner.json · 8/dele/3 · forklaring**
- Før: Den forklarende tilføjelse står midt i sætningen og skal have komma på begge sider.
- Nu: Den forklarende tilføjelse står midt i sætningen og skal have komma på begge sider. Sæt også komma foran at (startkomma).

**holdmissioner.json · 9/dele/0 · forklaring**
- Før: Vælg dit startkomma-system. Når ledsætningen midt i sætningen slutter, skal der komma.
- Nu: Sæt komma foran mens og der (startkomma). Når ledsætningen midt i sætningen slutter, skal der komma.

**holdmissioner.json · 9/dele/2 · forklaring**
- Før: Ledsætningen med om står først, så der skal komma. Komma foran hvad er valgfrit.
- Nu: Ledsætningen med om står først, så der skal komma. Sæt også komma foran hvad (startkomma).

**holdmissioner.json · 10/dele/1 · forklaring**
- Før: Når en ledsætning slutter, og helsætningen fortsætter, skal der komma. Komma foran der og at er valgfrit.
- Nu: Når en ledsætning slutter, og helsætningen fortsætter, skal der komma. Sæt også komma foran der og at (startkomma).

**holdmissioner.json · 11/dele/1 · forklaring**
- Før: Vælg dit startkomma-system. Efter ledsætningen med når skal der komma.
- Nu: Sæt komma foran hvor (startkomma). Efter ledsætningen med når skal der komma.
