# Rapport – Tekstværkstedet v2 (byen Havnstrup) · 16.12.2026

Status: v2 ligger som prøveversion på `redaktionen/v2/` (commit 247b561 af lead). Rettelserne efter `REVIEW_V2.md` er **ikke committet**. v2 er bygget med `python3 build.py` (ikke `--live`), og `redaktionen/index.html` (v1) er urørt.

## Hvad der er lavet i denne runde
Den forrige byggeagent havde lavet det meste: by, missioner, runder og build-validering. Jeg har vurderet arbejdet som sundt og bygget videre. Rettelser:
1. **build.py skrev til live-siden.** Nu skrives v2 til `redaktionen/v2/index.html`. Kun `python3 build.py --live` overskriver `redaktionen/index.html`.
2. **Regel 1 er mild (lead-beslutning 16.12).** I en R1-runde før en komma-runde godkendes både intet og punktum ved ALLE mellemrum, hvor det endelige tegn er komma foran og/men/eller/for/så – også "træt, men glad". Hellere for mild end at dømme et forsvarligt punktum forkert. Helsætnings-heuristikken er slettet. Rettet: et ord efter elevens punktum mistede sin kommarettelse.
3. **Regel 2 er flyttet ind i motoren** (`rundeOpgave`), så den kan unit-testes. Opgaveteksten viser alle rundens regler.
4. **build.py validerer nu `runde_regler` og `{RV}`-pladsholdere.**
5. **Personernes navne er med i navnesættet.**
6. **Visuelt:** kegler og et træ stod oven på hustage (fjernet). Gåde-ikonet overlappede teksten på mobil (rettet).
7. **Teksterne kan læses som tekst.** Instruktionen er én kort linje; rundens forklaring og regel 1-noten står under "❓ Reglen". Tomme mellemrum er smalle (7–9 px) og uden kant. De bliver en tydelig boks ved hover/fokus, når der er sat et tegn, eller ved bedømmelse; på touch har de en svag prikket understregning. Linjeafstanden er 1,8 (før 2,25). Det gælder både den store tekst og de små opgaver.
8. **record_answer på den rigtige server er gennemlæst** (kun en læsende `pg_get_functiondef`-forespørgsel; intet skrevet, og SQL'en står ikke i README). `p_qid` er `text` og gemmes som `left(p_qid, 20)`. Banen tjekkes mod R1–R10, og `p_context` gemmes som `left(…, 30)`. `answers` har ingen CHECK-begrænsning på qid. "ST-K1-R1" (8 tegn) og "stor tekst R2+R3" (16 tegn) bliver derfor accepteret uforkortet.

## Rettelser efter REVIEW_V2 (16.12)
| Hul | Rettelse | Bevis (test) |
|---|---|---|
| 1 | "!" er fjernet fra R1-menuen (intet/punktum/?), og instruktionen siger "punktum eller ?". | unit: R1-menuen har ikke "!"; ingen R1-opgave, intet spor og ingen stor tekst kræver "!" |
| 3 | Ret til kan ikke klikkes igennem. Kun tegn, eleven selv har sat forkert, markeres med rødt, og grønt vises først, når teksten er rettet. Manglende tegn meldes som et antal pr. linje ("Der mangler 1 tegn i linje 1"). Står over halvdelen af elevens tegn forkert, markeres intet ("Læs teksten højt …"). Menuen viser aldrig det rigtige tegn; efter to forsøg samme sted viser den reglen. Det gælder også R7 og R8. | Playwright: reviewerens rute ("." i 8 mellemrum) markerer ingen tomme mellemrum og intet grønt; ét forkert tegn markeres, det manglende meldes kun som antal; to forsøg giver "Reglen:" uden svar; 150 tilfældige klik løser ikke K1's store tekst |
| 2 | K2 er én samlet runde, R3+R4, med systemvalg (`runde_regler`, strengt system når runden omfatter R4). `build.py` afviser to runder med samme slags tegn. | unit: hver runde har sin egen slags tegn; en senere runde fjerner aldrig tegn, som en tidligere runde har rettet (tælles pr. kvarter); K2 kræver systemvalg og godkender begge systemer. Playwright: K2 har én runde med systemvalg |
| 4 | Din tur-personen i K5 hedder "Den gamle dame ved kaffebordet", og rammen nævner ikke navnet. Låsen spørger: "Hvem er Skyggen – og hvordan hænger hun sammen med Asta?" Koderne er Ellen Vinter, Ellen, Vinter, Astas mormor, Mormor Ellen og "Ellen Vinter Astas mormor". Kun lås-, NPC- og ramme-felterne i `verden.json` og lås-feltet i `historie.json` er ændret. Sporet S5-3 står uændret. | unit: K5's personer røber ikke navnet, og låsen kræver sammenkobling (Asta) |
| 5 | Instruktionen står i en hvid "pille" i alle kvarterer. `names()` tager kun ord med stort midt i en sætning (ikke efter kolon, anførselstegn, ¶ eller {RV}), som aldrig står med lille et andet sted og ikke er stopord. Personernes egennavne og navnekoden i låsen er kendte navne (`navnesaet`). | unit: Jeg, Ingen, Hvem, Nu, Kom, Der, Bliv, Gå, Ser, Vil, Kære, Huset, Røde, Redaktøren og Træner er ikke navne; Ellen, Vinter og Liv er. Playwright: hvid baggrund på instruktionen i alle 5 runder i K3 og K5 |
| 8 | Stederne har navneskilte på kortet. Der er 3 lokkesteder pr. kvarter (før 1), og et forkert besøg koster 1 mønt. | unit: alle pladser kan nås; ingen gåde nævner stedets navn. Skiltene er kun set på skærmbilledet |
| 9 | Sporopgaver logges med qid = sporets id og bane = sporets regel (uden mønter). | Playwright logget ind: qid S1-1, bane R1 |
| 10 | Din tur kræver mindst ét nøgleord fra rammen (samme første 5 bogstaver). Ellers står der "Handler din tekst om opgaven? … fx med ordene: …". | unit: "Min hund hedder Fido …" afvises i K1; en tekst om træningen godkendes; alle rammer har mindst 3 nøgleord |
| 11 | `(¶)` (valgfrit afsnit) før "Jeg er ked af besværet." i K5. | 5 kvarterer spillet igennem |
| 12 | Din tur-personerne har egne navne: Assistenttræner Bo, Lektor Sofie og Livs veninde Noor. | unit: ingen to personer med samme navn i samme kvarter |
| 13 | Mellemrummenes trykflade på touch er mindst 24×24 px, men de fylder visuelt som smalle mellemrum (negativ margen). | Playwright mobil: 24×24 |
| 14 | K4's lokkested Opslagssøjlen er omdøbt til Cykelstativet. | – |
| 15 | Fokus står på det første mellemrum (eller valg), når en opgave åbner. | Playwright: fokus i teksten |
| 16 | Gæster i 7. og 8. kl. gemmer hver for sig (`rv-gaest-7`/`-8`). "Hilsen Malte Storm" står uden punktum. "korrekturlæserinde" godkendes ved K2-låsen. | – |

## Påstande, som en test beviser
Unit-testen (`node test/test_motor.js`) har 3.968 tjek, og der er 0 fejl. Playwright-testen (`node test/test_v2.js`) har 100 tjek. Den er kørt 3 gange med 0 fejl i hver kørsel (efter review-rettelserne 16.12).

**Motor (unit-test)**
- **Regel 1:**
  - I R1-runden i K1 og K5 er både intet og punktum rigtigt ved komma foran og/men/eller/for/så mellem to helsætninger. "?" er forkert, og påkrævede punktummer kan ikke undværes.
  - Vælger eleven punktum, står punktum og stort bogstav rettet i de næste runder. Kommaet dér udgår af komma-runden, så der er ét komma færre.
  - Reglen er generel og mild, også i tekster, der ikke findes i spillet. Alle komma foran bindeord giver et valgfrit punktum, også "træt, men glad" og "Da vi kom hjem, og …". "Træt. Men glad." står rettet, og kommaet udgår. Komma i en opremsning giver intet valgfrit punktum.
- **Regel 2:** Hver runde logges som sin første regel med qid `ST-K#-R#`, og hver runde har sin egen forklaring. K5's runde 2 dækker R2+R3 og logges som R2.
- **Regel 3:**
  - `{RV1}`/`{RV2}` i K3 er ikke mellemrum, og hvert replikvalg har facit blandt svarene.
  - Navnesættet indeholder Asta, Viggo, Noah, Strandby, Mira, Jonas, Bob og Hansen, men ikke sætningsbegyndelser. Alle navne vises med stort i R1-runderne.
- **Kortet:**
  - Alle steder står på den plads, der passer til navnet, og alle pladser kan nås, når de tidligere porte er åbne.
  - En lukket port spærrer alle frie felter i næste kvarter, og der er ingen vej uden om. Med porten åben kan hele kvarteret nås.

**Spillet (Playwright mod mock)**
- **Kvarter 1 spillet helt igennem:** ankomst, 6 steder (4 spor med læsespørgsmål, hvor et forkert svar giver hint), stor tekst i 2 runder, Din tur med tekstretter og lås (2 forkerte koder, så den rigtige). Porten åbner, og Avisen bliver synlig. Spilleren går gennem porten med piletasten.
- **Regel 1 i brugerfladen:** Punktum ved ét valgfrit sted godkendes i første forsøg. Runde 2 viser "Strandby. Men", og kommaet dér er ikke et mellemrum.
- **Læsbarhed (K1, 1280 px):** instruktionen er én linje (28 px). 117 tomme mellemrum er højst 9 px brede og uden kant. Linjeafstanden er 1,8. Et sat tegn står i en tydelig boks. "❓ Reglen" viser rundens forklaring og regel 1.
- **Alle 5 kvarterer** er spillet igennem som gæst til finalen. Alle 10 runder har den rigtige qid (K2 har nu én samlet runde). Regel 2 virker i brugerfladen: forklaringen står under ❓ Reglen. Regel 3 virker også: Aflever er låst, til replikkerne er valgt.
- **Doven elev:**
  - Lås, stor tekst og Din tur kan ikke åbnes før tid.
  - Et forkert sted giver ingen opgave, og der kommer først et hint efter 2 forkerte besøg (i gåden og i notesbogen). Ingen gåde nævner stedets navn.
  - Aflever er låst uden arbejde, og et tvunget klik gør intet. Gæt overalt skal rettes til. "← Byen" giver ingen ledetråd.
  - Piletasten stopper ved den lukkede port, og et klik bag porten bliver afvist.
  - Elevversionen har ingen testkrog, heller ikke med `?test=1`.
- **Bevægelse:** piletaster og WASD virker, og spilleren står på et frit felt efter at være gået mod kanten. Klik på et felt får spilleren til at gå derhen. Klik på en person får spilleren til at gå hen og tale med personen. M slår minikortet til og fra.
- **Mobil 390 px (touch):** Der er ingen vandret rulning i byen eller i en opgave. Tryk får spilleren til at gå, knappen "Undersøg" vises, og tegnmenuen ligger i bunden.
- **Logget ind:**
  - Den store tekst logges som `ST-K1-R1`/bane R1 og `ST-K1-R2`/bane R2. Alle svar har bane R1–R10 og en delregel.
  - Din tur gemmes med `rv_gem_tekst`, og der er ingen ukendte parametre.
  - Fremskridtet gemmes på serveren (ca. 1.900 tegn, grænsen er 20.000). Det hentes på en anden computer, hvor porten er åben.
- **Øvrigt:**
  - Lærersiden virker uændret.
  - Der er ingen konsolfejl.
  - `build.py` rører ikke `redaktionen/index.html`.
  - Facit og de store tekster står ikke i kildeteksten.

## Skærmbilleder (deviceScaleFactor 1)
Billederne ligger i `test/skaermbilleder/`: `1_byen.png`, `2_sted.png`, `3_stor_tekst.png` og `4_laas.png`.

Min vurdering er, at byen virker indbydende for en 13-årig: klare farver, fodboldbane, tydelige "?" og gåden nederst. Men figurerne er enkle, og opgaverne er tekstkort uden meget liv. Den store tekst (117 mellemrum i K1) læses nu som en almindelig tekst med én linjes instruktion (nyt `3_stor_tekst.png`). Den er stadig lang – en "boss".

## Kendte svagheder (ikke bevist eller ikke løst)
- **Hul 7 (uddybende ledsætninger markeret som valgfrit startkomma)** ligger i `godkendt_*.json`, som en anden agent retter. Det er ikke rørt her.
- **Hul 16:**
  - "Undersøg"-knappen ligger stadig over den nederste del af kortet.
  - Facit kan stadig dekodes, og localStorage kan stadig ændres.
  - Gæster i samme klasse deler stadig fremskridt på en fælles pc.
- **Skiltene på kortet** kan dækkes af minikortet øverst til højre. Lokkestederne har ikoner (skilt, bænk, dør, opslagstavle), der ikke passer specielt til navnet.
- **Nøgleordstjekket i Din tur** er bevidst simpelt. En elev kan skrive ét nøgleord ind i en tekst om noget andet.
- **Regel 1 er bevidst mild.** Den godkender også punktum, hvor det er tvivlsomt ("træt. Men glad."). Det er lead-beslutningen; læreren bør vide det.
- **Navne, der kun står først i sætninger** i alle tekster, vises med lille i R1.
- **Elevens valg om startkomma** i en komma-runde føres ikke videre: senere runder viser altid komma.
- **Fremskridtet skrives af klienten.** En elev, der kan bruge udviklerværktøjer, kan låse op via localStorage eller fremskridtet.
- **Ikke testet:**
  - et rigtigt kald mod Supabase (record_answer er kun gennemlæst, se punkt 8);
  - på iPad/Safari;
  - med en klasse;
  - med de rigtige skrifttyper (testen blokerer Google Fonts, så overskrifterne på billederne står med en reserveskrifttype).
- **Steder nås i testen via teleport.** Testen springer hen nær stedet, men selve undersøgelsen sker med et rigtigt klik eller E. Lange gåture er kun testet ved porten og ved klik-for-at-gå.
- **`test/test_redaktionen.js` er v1-testen** og passer ikke til v2-skabelonen. Den er markeret i toppen.
- **Tomme mellemrum på touch** er 16 px brede (før 30 px). De er sværere at ramme på en telefon; testen rammer dem, men det er ikke prøvet med en rigtig finger.
- **Andres ændringer:** `VIDEN.md` var ændret af en anden proces, og den er ikke rørt her.

## Kilder (ekspertorientering)
- **MDN, Mobile touch controls** (developer.mozilla.org): `preventDefault` på canvas ved touch. Sikkerhed: høj. Spillet bruger `touch-action:none` og pointer-events.
- **dev.to, "Tap-to-move is harder than it looks"**: brug canvas-koordinater, snap til målet, og giv straks visuel kvittering for et tryk. Sikkerhed: middel, artiklen handler om 3D. Spillet snapper til feltet og viser en målring.
- **Room Escape Artist, "Escape room hint systems"** (2019): hints er hjælp udefra, mens ledetråde er selve spillet. Hold tempoet, så ingen sidder fast for længe. Sikkerhed: middel (praktikerblog). Det bakker op om modellen med hint efter 2 forkerte besøg.

## v3 §1 – tegnmenu, startkomma, gul markering (19.12.2026)
**Kilde:** DSN, *Komma – basisreglerne* (sept. 2025): startkomma er valgfrit, men samme princip i hele teksten; komma mellem helsætninger med og/men/eller/for/så. Om helsætninger uden bindeord siger basisreglerne intet (derfor gul, ikke rød). Sikkerhed: høj.
- **Fælles menu** (`motor.js` `MENU_ALLE`/`menuFor`): intet · komma · punktum · ? i alle klik-opgaver i begge spil (R1–R5, store tekster, holdtekster). Stort bogstav efter punktum/? kommer automatisk i alle klik-baner. I R1 er et mellemrum efter et komma, der står fast i teksten, ikke klikbart.
- **Startkomma kræves:** `(,)` = påkrævet komma (virker med både gamle og nye banker; testet mod de rå `X_bank.json` med `(,)`). Systemvalget er fjernet helt: ingen `strict`, `sys` ignoreres, ingen "system"-koder, ingen sysbox i UI. R4 hedder "Startkomma – sæt det hver gang", og hvorfor-kortet siger "Vi bruger altid startkomma i spillet (det er korrekt efter Sprognævnet – uden startkomma er også tilladt i dansk, men ikke her)". Tekstretteren (R4) spørger nu ved hvert manglende startkomma efter sige/tro-verber.
- **Gul:** komma, hvor facit er punktum mellem to helsætninger uden bindeord → `res = "gul"`, `ok = true`, `grade().gul = [indeks]`. Vises gult med "Her kan du sætte punktum eller bruge et bindeord – det gør sætningen tydeligere." (solo og holdkamp; værten sender `gul` i feedbacken). Point og mønter som for en rigtig tekst, men intet ekstra. Spillet har i dag ingen tidsbonus eller streak, så "ingen bonus" betyder bare, at der ikke kommer noget ekstra. Komma, hvor facit er ?, og komma til sidst er stadig forkert. Komma foran og/men/… (facit punktum) er helt rigtigt.
- **Punktum foran og/men/eller/for/så**, hvor facit er komma, er godkendt i R2–R5 (`alt`). Punktum andre steder og ? i komma-baner er forkert. I en R1-runde før en komma-runde er komma rigtigt ved `(.)`-steder og neutralt ved de andre kommaer, som komma-runden bedømmer.
- Tests: test_motor 10.211 tjek (inkl. nye unit-tests for punkt 1–3), test_v2 104 ✓ (menu, gul i UI, K2 uden systemvalg), test_holdkamp 89 ✓ (menu, værtens gul, elevens gule gengivelse). Hver kørt 2 gange med 0 fejl efter sidste ændring. `test_redaktionen.js` (v1) er ikke opdateret – den tester stadig v1-menuen og systemvalget.

## v3 §4 – mere liv i byen (19.12.2026)
Status: bygget og testet med mock. **Ikke committet.** v2 er bygget med `python3 build.py` (ikke `--live`). Den oprindelige version ligger som backup i `/home/claude/arbejde/by/`.

### Hvad er nyt
1. **Personer, der går rundt** (4 pr. kvarter, 20 i alt). Hver person har sin egen rute (`verden.js` `rute`/`gaaRute`), som er en løkke med 3 stop i personens eget kvarter. Ruterne regnes med alle porte lukket. Kommer spilleren tættere på end 2,3 felter, stopper personen og siger en kort replik i en taleboble (3 replikker pr. person, ny replik tidligst efter 11 sek.). Repliken læses også op for skærmlæsere. E hos en person uden opgave giver en ny replik uden pop-up. Klikker man på en person, venter personen. Personerne er **ikke med i kollisionen** og kan derfor aldrig spærre vejen. Når en ting og en person står tæt på hinanden, går tingen forud.
   - Roller: ★ = quest-giver (2 pr. kvarter) · ✎ = lille opgave fra banken (kvarterets regler, adaptivt niveau og normale mønter; derefter 3 minutters pause) · resten siger kun noget.
2. **Små quests, 2 pr. kvarter, i Blooket-stil:** ét kort med ikon, én forklaring, belønning og mærke. Questene er frivillige og har deres egen tilstand (`SV.by.q`). Missionens mål og gåde ændres ikke.
   - **Sedler:** 3 sedler (★) dukker op i kvarteret, og hver er en bankopgave (K1, K2, K4, K5).
   - **Skilt:** find skiltet, ret det, og gå tilbage til personen (K1, K3, K5).
   - **Jagt med nedtælling:** 75 sek. til at samle 4 ting ved at gå hen over dem (aviser, lys, hashtags), derefter én tekst (K2, K3, K4). Når tiden løber ud, er der ingen belønning, og eleven kan prøve igen. Uret står kun stille, mens en opgave er åben.
   - Belønning: 15 eller 12 mønter plus et 🏅 mærke i notesbogen. Notesbogen har nu "🏅 Mærker" og en quest-status pr. kvarter.
3. **Sætningssmeden** (⚒, en station i hvert kvarter) er et **trin i missionen** efter den store tekst og før Din tur. Allerede åbnede låse genåbnes ikke. Eleven skriver én sætning med kvarterets konstruktion, og `SAETNING.analyser()` analyserer den. build.py indsætter saetning.js ved `/*SAETNING*/`, og jeg har ikke ændret i saetning.js.
   - Krav pr. kvarter: K1 HS+LS → K2 LS først + HS → K3 HS + indskudt LS → K4 HS + 2 LS → K5 HS + indskudt + LS.
   - **Feedback i farver:** hovedsætning blå, ledsætning orange, indskudt ledsætning lilla. Et manglende komma står som et rødt komma, og spørgsmål er gule. Eleven får også stjerner og forklaringer.
   - **Godkendt kræver:** ingen sikre kommafejl, stort begyndelsesbogstav, et tegn til sidst og den krævede konstruktion.
   - **Mønter:** +10 første gang. En ny korrekt sætning giver +3 (højst 6 gange). Er sætningen længere end kravet (højere niveau og ingen spørgsmål), får eleven +8 og mærket "Mestersmed".
   - **Spærring for den dovne elev:** volapyk, for få ord, gentagne ord, smedens eget eksempel og flere sætninger afvises uden analyse og tæller ikke som forsøg. Efter 3 ægte forsøg kan eleven "Gå videre uden mønter", så en fejl i analysen aldrig låser missionen.
   - Sætningen gemmes hos læreren med `rv_gem_tekst` som Din tur. Banen er R4 (K2: R3). Opgaveteksten er "⚒️ Sætningssmeden (kvarter) · krav · elevens konstruktion · resultat", og smedens spørgsmål står som markeringer.
4. **Bevaret:** missioner, låse, store tekster, fremskridt på serveren (flet tager nu også quests, mærker og smedjen med), login, gul markering og fælles tegnmenu. motor.js, holdkamp_*.html og bank/ er ikke rørt.
5. **Fejl i eksisterende kode rettet:** `kst()` lavede en ny kopi ved hvert kald, så en ændring via en gammel reference kunne gå tabt. Nu fyldes standardværdierne på stedet.

### Påstande, som en test beviser
- `test_motor` (10.211 tjek) og `test_v2` (175 tjek, før 105) er kørt 3 gange hver efter sidste ændring. Der var 0 fejl i alle kørsler.
- **Personer:**
  - Der er 4 personer pr. kvarter, og ruterne går kun på frie felter i eget kvarter (sammenhængende løkker).
  - Personerne går (mindst n−1 har flyttet sig på 2,5 sek.).
  - Når spilleren er tæt på, stopper personen og siger noget. Knappen viser "Tal med …", og repliken læses op for skærmlæsere.
  - Når spilleren går væk, går personen videre.
  - Spilleren går lige igennem en person.
  - Klik på en person: spilleren går derhen, og samtalen starter. Den lille opgave giver mønter, og ✎ forsvinder.
- **Quests:**
  - Quest-kortet viser belønning, mærke og "frivillig".
  - Sedler-questen: 3 sedler løst, mærke og mønter. Missionens mål og gåde er uændret undervejs.
  - Skilt-questen: find → ret → tilbage til personen.
  - Jagten: uret tæller ned, tingene samles op ved at gå over dem, og når tiden løber ud, er der ingen belønning. Et nyt forsøg med alle 4 fundet giver en tekst og mærket.
  - Notesbogen viser mærker og quests.
- **Smed i K1:**
  - Kommer efter den store tekst. Gåden og Din tur-personen sender eleven derhen.
  - Volapyk, "bla bla", for kort, eksemplet og samme ord igen afvises uden mønter, og volapyk tæller ikke som forsøg.
  - Manglende startkomma giver "Næsten!", et rødt komma og 0 mønter.
  - To sætninger afvises. HS+HS (og) afvises, fordi konstruktionen ikke passer. Lille begyndelsesbogstav og intet punktum er sikre fejl.
  - Korrekt HS+LS giver +10. Samme sætning igen giver 0. HS+2 LS giver +3+8 og Mestersmed.
  - K2 afviser HS+LS og godkender LS først.
  - "Gå videre uden mønter" vises kun efter 3 ægte forsøg.
- **Logget ind og øvrigt:**
  - Logget ind: smedens sætning gemmes med `rv_gem_tekst` (R4, konstruktion i opgaveteksten) ved siden af Din tur.
  - Alle 5 kvarterer kan spilles igennem med smedjen som trin.
  - Der er ingen konsolfejl.

### Skærmbilleder (set og vurderet)
- `5_personer.png`: Lille Oscar stopper og siger "Se mig drible!". ★, ✎ og ⚒ kan skelnes fra missionens ? og !. Byen virker mere levende.
- `6_quest.png`: quest-kortet er tydeligt og kort.
- `7_smed.png`: den farvede analyse er let at læse.
- Svagheder:
  - Smedens navneskilt kan dækkes af "Tal med"-knappen.
  - Testens teleport udløser kvarter-beskeden ("⚽ Sportsklubben") over smedens knapper på billedet. Det sker ikke ved almindelig gang.

### Kendte svagheder, ikke løst
- **Smedjen er et påkrævet trin** (min fortolkning af "Din tur bliver …" og Kims "eleverne skal anvende startkommaet"). Hvis Kim hellere vil have den frivillig, er det én linje i `maal()` (`SMED_TIL`).
- **Analysen kan tage fejl:** saetning.js fanger ca. 85–90 % af fejlene på ukendte sætninger (RAPPORT_SAETNING). En korrekt, usædvanlig sætning kan blive afvist på konstruktionen. Derfor er der "Gå videre uden mønter".
- saetning.js blev ændret af en anden agent samtidig. Testene er grønne mod den version, der lå der 19.12.
- **Volapyk med rigtige småord** (fx "Jeg er glad, fordi jeg er glad i dag") kan godkendes. Grammatisk er det korrekt; en lærer ser sætningen.
- **Personernes position gemmes ikke**, og de står samme sted efter genindlæsning. En jagt, der er i gang, nulstilles ved genindlæsning og ved log ud.
- **Ikke testet:** rigtig Supabase (kun mock: `rv_gem_tekst` med samme parametre som Din tur), iPad/Safari og en klasse. Touch med personer er kun testet indirekte (mobiltesten med frosne personer).
- Mange talebobler kan give mange skærmlæser-beskeder (aria-live polite).

### Kilder (ekspertorientering)
- **Nadolny m.fl., *Simulation & Gaming* 2018** (Iowa State University): i udskolingen motiverer udfordring, feedback, konkurrence og en kreativ fortælling. Quests og øjeblikkelig feedback virker på alle trin. Badges og ikke-faglige belønninger "may not be as effective". Sikkerhed: middel, for undersøgelsen bygger på lærernes spildesign, ikke på målt læring. Konsekvens: questene er korte med øjeblikkelig feedback og hænger sammen med fortællingen. Mærkerne er pynt; de faglige opgaver bærer.
- **Mikkelson, "Adding life to worlds with dialogue barks"** (Game Developer, 2020): korte replikker, der reagerer på spilleren, giver hver person sin egen personlighed. De skal være diskrete, fordi de gentages. Sikkerhed: middel (praktiker). Konsekvens: 3 replikker pr. person, ny replik tidligst efter 11 sek. og tydelige roller.
- DSN, *Komma – basisreglerne* (sept. 2025): startkomma er spillets norm (se v3 §1). Sikkerhed: høj.
