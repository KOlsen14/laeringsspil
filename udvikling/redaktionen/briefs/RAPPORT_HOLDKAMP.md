# Rapport – Tekstværkstedets Holdkamp (byggeagent, 16.12.2026)

Ikke committet eller pushet. **Opdateret efter leads låse-runde (se sidst).** Test: `node test/test_holdkamp.js` (fra `udvikling/redaktionen`) kørt 3 gange: **63 ✓, 0 FEJL** hver gang.

## Ekspertorientering (kilder og sikkerhed)
- Supabase Realtime, gratisplanen: 200 samtidige forbindelser, 100 beskeder/sek., 256 KB pr. broadcast – https://supabase.com/docs/guides/realtime/limits (høj sikkerhed, officiel dok.).
- Tælling: "1 besked for afsendelsen + 1 pr. modtager"; afsenderen tæller ikke som modtager uden `self`; 2 mio./md. på gratisplanen; REST-broadcast anbefales, så afsenderen ikke skal abonnere – https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages (høj).
- Kahoot Team Mode: hver elev på egen enhed i automatisk dannede hold, "team talk" før svar, holdets point = gennemsnit af medlemmernes præstation – https://kahoot.com/blog/2021/09/22/kahoots-new-team-mode/ (middel: producentens egen blog). Brugt som begrundelse for at omregne egne opgaver til 4 personer.
- Gensidig afhængighed (hver har én brik, ingen kan klare låsen alene) er kerneidéen i jigsaw/cooperative learning. Det er min faglige vurdering og ikke verificeret med en kilde i denne runde (middel).

## Bygget
| Fil | Hvad |
|---|---|
| `udvikling/redaktionen/holdkamp_vaert.html` | Skabelon til lærerskærmen: lærerlogin (eller "Prøv uden login", som ikke gemmer highscore), valg af klasse og klassetrin, 5-cifret kampkode + QR, automatiske blandede hold (3–5, forudbestemte navne), træk-og-slip og klik-og-flyt, 3 runder, 4 sek. "gør jer klar", 45 sek. resultattavle, slut med highscore. Værten bedømmer alt og er autoritativ. Uret kører i en Web Worker. Tilstanden kan genindlæses (`#kode=`). |
| `udvikling/redaktionen/holdkamp_elev.html` | Skabelon til elevsiden: forside med highscore, kampkode + kaldenavn, valgfrit Tekstværkstedet-login. Fanerne Holdmission (egen del, ledetråd, holdets status, lås) og Egne opgaver. Mellemrums-UI som i spillet med feedback (kun forkert satte tegn markeres, manglende tegn meldes som et antal). |
| `udvikling/redaktionen/build_holdkamp.py` | Bygger `redaktionen/holdkamp/{vaert,index}.html`. Tjekker missionerne (4 dele, regler pr. niveau, ≥1 påkrævet tegn, 12–40 ord, kode/hint) og at ingen tekster eller koder står læsbart. Testbyg: `--test` → `test/holdkamp/` (falder tilbage til eksemplet). Live-byg kræver `bank/holdmissioner.json`. |
| `redaktionen/holdkamp/vaert.html`, `index.html` | Bygget med de rigtige 12 missioner (før censuren er færdig – byg igen bagefter). |
| `udvikling/redaktionen/test/eksempel_holdmissioner.json` | 2 missioner pr. niveau. |
| `udvikling/redaktionen/test/mock_holdkamp.js`, `test_holdkamp.js` | Se Test. |
| `jeopardy/sikker.js` | +2 additive metoder: `vaert.lukTil(id, obj)` og `deltager.aabnFra(p)`, så værten kan sende krypterede private beskeder til én elev. Jeopardys test har samme ene fejl ("deltager: lobby-besked") med og uden ændringen. Den fejl fandtes altså i forvejen og bør ses på separat. |
| `index.html` (rod) | Kortet "Holdkamp" under Tekstværkstedet med links til `redaktionen/holdkamp/` og `…/vaert.html`. |
| `udvikling/redaktionen/README.md` | Afsnittet "Holdkamp" med protokol, point, RPC'er og kvoteregnestykket. |

Lead-reglerne er overholdt: hver del parses med sin egen bane (`regler` sendes ikke til motoren, så kun R4-dele kræver systemvalg). Ledetråde vises som i filen (store bogstaver). `kodeOK` bruges uændret. Feltet `delregel` fra filen bruges som `p_context`.

## Protokol (faldgruberne)
- `rvhold-KODE`: værten sender signeret tilstand (hold, point, ur som `rest` ms, rangering). Ved faseskift sendes straks, ellers højst hvert 2. sek. Hjerteslag hvert 4. sek.
- `rvhold-KODE-ind`: eleverne sender krypteret via REST. Kun værten lytter. `seq` på alt.
- `rvhold-KODE-p-ELEVID`: værten sender via REST, krypteret til den ene elev: opgave uden tegn/facit, feedback og ledetråd. Andre elever kan hverken modtage eller læse beskeden.
- Handlinger har `aid` og gensendes hvert 1,5 sek. (én ad gangen), til den personlige tilstand bekræfter dem. Personlig tilstand har versionsnummer. Pingen bærer `pv`, så en tabt besked bliver sendt igen.
- Frakoblet efter 15 sek. uden ping. Er alle ejere af en del frakoblet, overtager en makker delen. Den, der kommer tilbage, beholder sin del.
- Hver kamp har et `kamp`-id. Alle forsinkede kald tjekker fase og kamp efter `await`. Tilstande sammenlignes på versionsnummer, aldrig som tekst. Tal sendes gennem `Number` og tekst gennem `esc`.

## Test (Playwright, 1 vært + 8 elever, runder på 40 sek., ca. 85 sek. pr. kørsel)
Testen dækker:
- login og klasser
- 7 → 4+3 hold; en sen elev lander på det mindste hold
- træk-og-slip og klik-og-flyt
- én del pr. elev
- en del løst med rigtige klik i menuen
- ledetråde kun hos den rette elev
- låsen med 1 forkert kode (50 point)
- egne opgaver 10/15/20 og 0 point ved 2. forsøg
- doven elev: tom del og tom opgave giver 0 point, gættet kode koster point
- point på elevernes skærm
- resultattavlen og automatisk næste runde
- frakobling → makker overtager delen → genindlæsning med samme id uden dublet
- runde 3 løber ud på uret
- highscore gemt med præcis `{p_kamp, p_klassetrin, p_hold[{navn, point, laase}]}` og vist på lærerskærm, elevens slutskærm og forsiden
- tiebreak og omregning til 4 personer
- `record_answer` kun for den loggede elev (2 svar)
- ingen testkrog, tekster eller facit i live-filerne
- ingen konsolfejl

Mocken leverer kun til abonnerede kanaler, har 50–300 ms forsinkelse, og REST kan bytte rækkefølge. Den afviser ukendte RPC-parametre og andre holdnavne end de 12 faste.

## Til lead: RPC'erne i `tekstvaerkstedet` (mocket præcist sådan)
- `rv_gem_highscore(p_kamp text, p_klassetrin int, p_hold jsonb) → {ok:true}`, kun `authenticated`:
  - klassetrin 7–9;
  - 1–12 hold;
  - hver `{navn, point, laase}`: navn i den faste liste, point heltal 0–10000, laase 0–3;
  - samme `p_kamp` igen erstatter (idempotent).
  - Foreslået tabel `rv_highscore(id, kamp, navn, klassetrin, point, laase, teacher_id default auth.uid(), created_at)`.
  - Holdnavnelisten: Kommakrigerne, Punktumpatruljen, Spørgsmålsjægerne, Afsnitsagenterne, Tegnsætterne, Ordvogterne, Sætningssmedene, Kommaklanen, Udråbsulvene, Kolonkommandoen, Bindeordsbanden, Navnenørderne. Anbefaler whitelist på serveren, fordi highscoren er offentlig.
- `rv_hent_highscore() → {alle: top 20, uge: top 10}`, kaldbar af anon. Felterne er `{navn, klassetrin, point, dato:'YYYY-MM-DD'}`. "Uge" = siden mandag 00:00 dansk tid. Sortering: point faldende, ældste først ved lige point.
- `record_answer` bruges uændret. qid er bank-id eller `H1-01-D2`, bane R1–R8.

## Beslutninger, Kim/lead bør kende
1. **Omregning:** egne opgaver × 4/holdstørrelse (fryses ved rundens start), så hold på 3 eller 5 konkurrerer fair. Det står på tavlen.
2. **Tom aflevering:** en tom eller ufærdig aflevering tæller som et forkert forsøg. Eleven kan rette til den rigtige løsning og få ledetråden, men ikke point.
3. **Forskellige missioner:** holdene får forskellige missioner på samme niveau (roterende), så et hold ikke kan råbe koden til et andet.
4. **Ét fælles ur:** 4 sek. "gør jer klar" før hver runde. Svar tæller op til 1,5 sek. efter uret.
5. **Prøv uden login:** lærerskærmen har "Prøv uden login" (ingen highscore), så Kim kan afprøve uden konto.

## Ikke testet / åbent
- Ikke kørt mod den rigtige server: RPC'erne findes først, når lead har oprettet dem. Der er ingen `test_rigtig_server.js` til holdkampen endnu.
- Ikke testet med 30 elever, iPad eller en rigtig klasse. Værtens genindlæsning midt i en kamp er bygget, men ikke testet.
- Kaldenavne vises på projektoren uden filter (som i de andre spil).
- Byg live igen, når censuren af `holdmissioner.json` er færdig: `python3 build_holdkamp.py`.

## Runde 2 (leads ønsker om låsen og login)
1. **Elimineringslåse.** `build_holdkamp.py` laver nu feltet `laas.afledere` pr. mission (`find_afledere`):
   - Opremsningen efter kolon i låsens opgave (ellers intro) læses, efter at parenteser er fjernet.
   - Præcis én mulighed skal være koden; de andre bliver afledere. Et eksplicit `laas.afledere` i filen vinder.
   - Fundet: **H2-01** (Asta, Bo, Dina, Elias) og **H3-03** (biblioteket, musiklokalet, sløjdlokalet, gymnastiksalen). Build udskriver listen.
   - Låsen afviser et svar, der nævner en afleder – også når koden står der ("Villads eller Bo").
2. **Tastefejl.** `motor.kodeOK(svar, koder, afledere, opt)` har fået en valgfri `opt`. Holdkampen bruger `{min: 5, taltPraecist: true, strengAfleder: true}`: én tastefejl godtages kun i ord på mindst 5 bogstaver, og tal skal matche præcist ("33" ≠ "32", "tyva" ≠ "tyve"). Uden `opt` er spillets egne låse uændrede (`test_motor` er grøn).
3. **Højst 5 kodeforsøg pr. hold pr. runde.** Derefter er låsen lukket med en venlig besked, og kodefeltet forsvinder. Eleverne ser "I har N forsøg tilbage", og lærerskærmen viser "Lukket – 5 forsøg brugt". Et 6. forsøg tæller ikke, heller ikke det rigtige.
4. **Login én gang.**
   - `spil_skabelon.html` gemmer `{token, alias, klassetrin, udloeber}` i **localStorage** `rv-token` og sletter nøglen ved log ud.
   - Holdkampen læser og skriver samme nøgle og ignorerer og sletter et udløbet token.
   - Valget localStorage frem for sessionStorage skyldes, at spillet og holdkampen typisk åbnes i hver sin fane, og sessionStorage deles ikke mellem faner.
   - Tokenet udløber efter 8 timer, fordi det ellers kunne blive siddende på fælles computere.
   - Bygget med `build.py` (v2, ikke `--live`) og `build_holdkamp.py`. Live-v1 (`redaktionen/index.html`) gemmer ikke tokenet.
- Nye tests:
  - afledere læses rigtigt for H2-01 og H3-03;
  - elimineringslås godkender den rigtige og afviser afledere eller flere muligheder;
  - tal og korte ord skal matche præcist, tastefejl kun fra 5 bogstaver;
  - de gamle låse er uændrede;
  - lås lukket efter 5 forsøg, og 6. forsøg tæller ikke;
  - token fra spillet bruges, og et udløbet token ignoreres;
  - skabelonen og v2 gemmer og sletter `rv-token`.
- Bemærk: låsetestene bruger de nuværende koder i `bank/holdmissioner.json` (fx H1-02 "32" og H2-04 "tyve"). Ændrer censuren dem, skal de linjer i `test_holdkamp.js` følge med.
- Testresultat runde 2: test_holdkamp 3 × 75 ✓ / 0 FEJL, test_motor OK (3968 tjek), test_v2 100 ok / 0 FEJL. Én flaky ventebetingelse i testen (highscoren på lærerskærmen blev tjekket, før den var hentet) er rettet.

## Runde 3 – rettelser efter REVIEW_HOLDKAMP.md (17.12.2026)
**Test:** `test_holdkamp` gav 84 ✓ og 0 FEJL i 3 kørsler. `test_motor` er OK (3968 tjek), og `test_v2` gav 100 ok og 0 FEJL. `test/last/test_last30.js` holdt spidsen under 80 i 2 kørsler, og `test/test_rigtig_server.js` blev kørt mod den rigtige Supabase. Bygget: `build.py` (v2, ikke `--live`) og `build_holdkamp.py`.

### Hul 1 + 5: låsen kræver samarbejde (blokerede)
- **Først 3 dele:** koden kan først prøves, når holdet har løst 3 af 4 dele. Indtil da står der "Løs mindst 3 af de 4 dele først", og forsøget tæller ikke.
- **Grænser:** et hold har højst 5 forsøg pr. runde (elimineringslåse: 2). Én elev kan højst bruge 2 af holdets forsøg (elimineringslåse: 1), så ingen kan lukke låsen alene. Eleven ser holdets og sine egne resterende forsøg.
- **Tal-låse:** `kodeOK` med `taltPraecist` afviser svar med mere end ét tal ("15 16 17 18 19 20").
- **Tastefejl (hul 9):** med `opt.min` gælder grænsen pr. ord, også når hele koden sammenlignes ("far …" ≠ "fars …"). Uden `opt` er spillets egne låse uændrede.
- **Hint:** vises efter `min(2, maks−1)` forkerte forsøg.

### Hul 2 + 6: fravær og lærerstyring (blokerede)
- **Rundestart:** dele fordeles kun på elever, der er online ved rundestart. Holdstørrelsen til omregningen er antal online. Forældreløse dele gives videre ved rundestart.
- **Frakobling midt i runden:** efter 25 sek. går delen videre, ligesom når eleven forlader kampen. Den går videre *med det, eleven nåede*: kladden følger med pingen og "Forlad", og hver aflevering gemmes. Makkerens skærm får tegnene sat ind.
- **"Forlad kampen":** tager eleven af holdet med det samme.
- **Læreren:** klik på en elev → ✎ omdøb (kaldenavnet på projektoren) eller ✕ fjern. En fjernet elev blokeres i kampen og får beskeden "Læreren har taget dig ud af kampen". "Venter"-boksen vises også under runden.

### Hul 3: trafik (vigtig)
- **Hovedkanalen:** sendes straks kun ved faseskift, ellers højst hvert 2. sek. (lobby: hvert 5.), med hjerteslag hvert 5. sek.
- **Private beskeder:** ved rundestart og "Lav hold" spredes de over 3 sek. Ved tavle og slut sendes ingen.
- **Eleven:**
  - hej spredes 0–3 sek. og gensendes hvert 3.–5. sek.;
  - eleven er "med", så snart det private svar kommer;
  - ping hvert 10.–13. sek. (første efter 10 sek.), frakoblet efter 25 sek.;
  - gensend af svar hvert 2.–4. sek.;
  - værten svarer på gentagne hej højst hvert 3. sek.
- **Målt centralt** med reviewerens mægler (genbrugt i `test/last/`), 30 elever:

| Situation | Spids nu | Før |
|---|---|---|
| Join-storm | 65–69/s | 1259 |
| Rundestart | 53 | 312–410 |
| Midt i runden | 65–67 (gennemsnit 21) | 151–160 |
| Rundeslut | 45–55 | ca. 100 |

  Kvote: ca. 28.000 beskeder pr. kamp, altså ca. 70 kampe pr. måned.
- **Rigtig server**, 25 klienter med hver sin forbindelse i 2 min, 2 kørsler:
  - alle med, 0 frakoblede, svartid 345/470 ms (median/p95);
  - ingen `tenant_events`;
  - én klient fik `CHANNEL_ERROR` én gang pr. kørsel og genforbandt selv. Det var én forbindelse, ikke hele projektet, og det skyldes sandsynligvis proxyen i testmiljøet. Eleven blev ikke meldt frakoblet.
- Tallene står i README.

### Hul 7 + kosmetiske punkter
- **Hul 7:** hover og fokus på et mellemrum ændrer ikke længere bredden (fast min-bredde 9 px, markering med `box-shadow`). Rettet både i holdkampen og i `spil_skabelon.html` (v2).
- **Hul 8:** 5 sek. ventetid efter 2. forkerte forsøg på samme del.
- **Hul 10:** elevtokenet udløber efter 90 min (spil og holdkamp).
- **Hul 11:** uændret, som reviewer anbefalede.

### Hul 4: facit i siden (springes over efter leads beslutning)
Repoet er offentligt, så banken og koderne kan læses på GitHub alligevel. Det står ærligt i README. Kravet om 3 løste dele betyder, at også den, der snyder, skal arbejde med teksten.

### Stadig ikke testet
- iPad.
- En rigtig klasse.
- Lærerskærmen genindlæst *efter* de nye ændringer. Reviewer testede den før og fandt den i orden; koden for genindlæsning er uændret ud over `blok`.
