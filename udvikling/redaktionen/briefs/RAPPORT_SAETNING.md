# Rapport: Sætningsretteren (`saetning.js`), 19.12.2026

## Leverancer
- `saetning.js`: ren logik uden DOM, med samme UMD-mønster som motor.js (`require` i node, `window.SAETNING` i browseren). Den er ikke koblet ind i build.py eller spillene endnu.
- `test/saetninger.json`: 196 sætninger, jeg selv har skrevet. 128 har korrekte kommaer, og 68 har i alt 82 kommafejl.
- `test/test_saetning.js`: kør `node test/test_saetning.js`. Med `-v` vises alle afvigelser.
- `test/saetning_demo.html`: skriv en eller flere sætninger og se dem farvet efter HS/LS/indskud med fejl og spørgsmål, stjerner og point. Der er også 7 eksempelknapper.

## Testtal
| | Krav | Resultat |
|---|---|---|
| Falske sikre fejl på korrekte sætninger | 0 | **0** |
| Kommafejl fanget (som fejl eller spørgsmål) | ≥ 85 % | **100 %** (82/82), heraf 73 som sikker fejl |
| Struktur rigtig | ≥ 90 % | **100 %** (196/196) |
| Korrekte sætninger med unødigt spørgsmål | – | 0/128 |

**Ærligt tal:** Sættet ovenfor har jeg brugt til at tune reglerne, så 100 % er for pænt. Derfor skrev jeg bagefter et kontrolsæt på 42 nye sætninger, som jeg ikke tunede på (`/home/claude/arbejde/saetning/holdout_kontrolsaet.js`). Første kørsel gav 0 falske sikre fejl, 16/18 fejl fanget (89 %) og struktur 41/42 (98 %). Den ene lexikonfejl (*vi ses*) er nu rettet, så tallet er 17/18 og 42/42. **Forvent ca. 85–90 % fangst på rigtige elevtekster.**

DESIGN_V3 §2 kræver, at sætningerne tjekkes af en anden. Det er **ikke sket**: én agent har skrevet både facit og motor. En reviewer bør lave et uafhængigt sæt.

## Hvad den kan
- **Finder** helsætninger, sideordnede helsætninger (og/men/eller/for/så), ledsætninger og indskudte ledsætninger. Ledsætninger findes ud fra indleder plus grundled og udsagnsled, som i DSN's "Find ledsætning". Indlederne er at, om, når, hvis, fordi, selv(om), mens, da, før, inden, siden, indtil, efter at, for at, uden at, som om, så snart, som, der, hv-ord, hvilket og jo … jo. Ledsætninger uden indleder efter sige/tro-verber og efter superlativ (*den sjoveste dag, jeg har haft*) findes også.
- **Ordstilling** bruges til at se, hvor hovedsætningen fortsætter. Står udsagnsleddet før grundleddet, er det en helsætning efter et forfelt (*Om morgenen spiser vi* er ikke en ledsætning). Indskud genkendes som en ledsætning efter et kort grundled uden udsagnsled.
- **Sikre kommafejl:** manglende startkomma (kræves altid), manglende slutkomma, manglende komma efter et indskud, manglende komma før bindeord mellem helsætninger og komma lige efter en indleder.
- **Spørgsmål (gul):** komma mellem to helsætninger uden bindeord (*punktum-mulighed*, ingen bonus), komma foran *og* i en opremsning eller ved samme grundled, komma før *at* + navneform, komma efter et forfelt (*Efter skole, gik vi*), usikre indledere (*end*, *ligesom*, *efter* uden *at*, sammenligning med *som*), en ledsætning uden hovedsætning, og navne i opremsning uden komma.
- **Andre sikre fejl** (`andreFejl`): stort begyndelsesbogstav og tegn til sidst.
- **Ingen falske fejl** ved ordenstal (*2. plads*, *8.b*), forkortelser (*kl.*, *kr.*, *fx*, *Kbh.*), forbogstaver (*H. C. Andersen*), replikker (replik og anførende sætning analyseres hver for sig), tiltale, svarord, spørgsmål, udråb og apposition.
- **Point** (kun når der ikke er sikre kommafejl; ellers 0 point og "Næsten! Tjek kommaet foran 'x'"):

  | Niveau | Konstruktion | Point |
  |---|---|---|
  | 1 | Kun helsætninger | 1 |
  | 2 | HS+LS | 2 |
  | 3 | HS+indskudt LS eller HS+HS+LS | 3 |
  | 4 | HS+indskudt+LS eller HS+2 LS | 5 |
  | 5 | HS+HS+2 LS eller 3+ LS | 8 |

  Stjerner = niveau. `niveau` gemmes også ved fejl, så spillet kan vise "næsten".

## Hvad den ikke kan (kendte grænser)
- Den er regelbaseret og har ingen ordbog over alle danske verber. Ukendte verber i -er, -ede og -te gættes ud fra endelsen og placeringen. Sjældne verber kan få et indskud eller et manglende slutkomma til at blive overset. Det giver hellere en manglende markering end en forkert.
- Den finder ikke ledsætninger uden indleder, bortset fra efter sige/tro-verber og superlativ (*Bogen jeg læste var god*). Den finder heller ikke sætningsknuder.
- Indskud efter udsagnsleddet (*Jeg har, som du ved, ingen penge*) tælles som almindelig LS, ikke som indskudt.
- Manglende komma i opremsninger fanges kun ved navne (*Sara Ali og Emma*). Overflødigt komma foran forholdsord (*glæder mig, til at*) fanges ikke.
- Sideordnede ledsætninger (*hvis det regner og vi keder os*) giver kun et spørgsmål og aldrig en fejl.
- Stavning og bøjning tjekkes ikke. Det gør motor.js' tekstretter.

## API (kort)
`SAETNING.analyser(tekst)` → `{saetninger:[{tekst, start, slut, dele:[{type, start, slut, indleder, fortsat}], struktur, kommaFejl:[{pos, ord, slags, sikker, besked}], spoergsmaal:[{pos, slut, slags, besked}], andreFejl, niveau, stjerner, point, ros}], point}`
- `pos` er tegnindekset i hele teksten. Ved mangler-* er det der, kommaet skal stå (slutningen af ordet før). Ved overflødigt er det kommaets plads. `ord` er ordet efter.
- `dele` er farvestykker uden overlap. Et indskud deler sin hovedsætning i to stykker, og det andet stykke har `fortsat:true`.
- Eksporterer også `FORKLARING` (korte elevforklaringer pr. type) og `NAVN`.

## Integration (til lead)
- build.py skal indsætte `saetning.js` på samme måde som motor.js i Tekstværkstedet (Din tur / Sætningssmeden) og i holdkamp_*.html (Sætningssmedjen). Det har jeg ikke rørt.
- Opgaver af typen "skriv en sætning med konstruktion X" kan sammenligne `niveau` eller `struktur` med kvarterets mål (kvarter 1: niveau ≥ 2 … kvarter 5: niveau ≥ 4).
- Demoens farvning (`farv()` i saetning_demo.html) kan genbruges direkte.

## Kilder og sikkerhed
- DSN, *Komma – basisreglerne* (sept. 2025): startkomma er valgfrit efter DSN, så "kræves" er spillets egen norm. Med startkomma skal der være komma om hele ledsætningen. Der skal være komma mellem helsætninger med og/men/eller/for/så og komma om indskud. Sikkerhed: høj. https://dsn.dk/wp-content/uploads/2024/12/Komma-basisreglerne_september-2025.pdf
- DSN, *Find ledsætning* (indleder, ikke-testen, flyttetesten, at en ledsætning har grundled og udsagnsled). Sikkerhed: høj. https://test.dsn.dk/wp-content/uploads/2021/01/Find-ledsaetning.pdf
- VIDEN.md §3 (projektets regelgrundlag).
- Middel sikkerhed: komma efter forholdsord foran at-sætning (*glæder mig til, at*) er markeret som sikker fejl efter startkomma-princippet. Komma ved sammenligning (*end jeg troede*) er bevidst kun et spørgsmål.
- Grammatip og indidansk har jeg ikke slået op i denne runde. Fagbegreberne følger DSN og VIDEN.md.

---
## Runde 2 – efter uafhængig review (REVIEW_SAETNING.md), 19.12.2026
Alle 5 forbedringer fra reviewen er lavet. Jeg har ikke tunet på reviewerens sæt. Hvert mønster har i stedet fået 37 nye sætninger, som jeg selv har skrevet.
1. *om* efter et udsagnsord med fast forholdsord (*handler om en dreng, der …*) starter ikke længere en ledsætning. *så* + tillægsord eller biord (*så mange, så hurtigt*) starter ikke en helsætning.
2. **Punktum + mellemrum + lille bogstav** deler nu i to sætninger og giver en sikker stort-bogstav-fejl. Det sker ikke efter forkortelser, ordenstal og forbogstaver eller efter replik med anførselstegn.
3. **Indskud med *der/som* uden kommaer** findes nu også, når udsagnsleddet ender på -er (*fylder*). Det er sikkert for kendte verber og et spørgsmål for gættede. "Mangler der en hovedsætning?" vises kun, når hele sætningen er ledsætning(er).
4. **Nye spørgsmål:** *, som* uden udsagnsled (sammenligning), *, for at* + navnemåde, komma mellem udsagnsled og genstandsled (*Jeg har, en hund*), punktum efter et spørgsmål (hv-ord eller udsagnsled først) og en egen besked ved komma foran *og* i en opremsning.
5. **Ledsætning uden indleder** efter superlativ eller *den/det … + jeg/du/hun …* findes nu (HS+LS) både med og uden komma. Uden komma giver det et spørgsmål.
6. **Point:** to korrekt kommaterede helsætninger giver 2 point (før 1). Sikre fejl i stort bogstav eller slut-tegn giver 0 point og "Næsten! Husk …".
7. Initialt *hv*-ord kan være en ledsætning (*Hvad han sagde, var …*).

### Tal efter runde 2
| Sæt | Falske sikre | Fanget | Struktur | Spørgsmål på korrekte |
|---|---|---|---|---|
| Eget sæt (233, heraf 37 nye) | 0 | 95/95 | 233/233 | 0/154 |
| Eget kontrolsæt (42) | 0 | 17/18 | 42/42 | 0 |
| **Reviewerens blindsæt (100), kørt én gang med koer.js** | **0/50** | **63/63** fejl + 3/3 tvivl som spørgsmål | **98/100** (korrekte 48/50) | **0/50** (før 2/50) |

Optællingen på blindsættet er min egen (`/home/claude/arbejde/saetning/score_uafh.js`) og er lidt mildere end reviewerens. Med samme optælling gav v1 57/63 fanget og struktur 92/100, mod reviewerens 55/63 og 93/100. Fremskridtet fra 57 til 63 er sammenlignet på samme måde. Reviewerens gamle resultat ligger i `resultat_v1.json`/`out_v1.txt`.

Stadig ikke løst: lille bogstav i bynavne (*københavn*) kræver en navneliste.
