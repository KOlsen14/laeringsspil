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
