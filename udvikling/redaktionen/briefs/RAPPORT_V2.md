# Rapport – Tekstværkstedet v2 (byen Havnstrup) · 16.12.2026

Status: bygget og testet mod mock-Supabase. **Ikke committet eller pushet.** Live-siden `redaktionen/index.html` er stadig v1-betaen (git-versionen er genskabt).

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

## Påstande, som en test beviser
Unit-testen (`node test/test_motor.js`) har 3.941 tjek, og der er 0 fejl. Playwright-testen (`node test/test_v2.js`) har 89 tjek. Den er kørt 3 gange med 0 fejl i hver kørsel (efter rettelserne 16.12).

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
- **Alle 5 kvarterer** er spillet igennem som gæst til finalen. Alle 11 runder har den rigtige qid. Regel 2 virker i brugerfladen: forklaringen står under ❓ Reglen. Regel 3 virker også: Aflever er låst, til replikkerne er valgt.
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
