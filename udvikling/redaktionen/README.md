# Tekstværkstedet (arbejdstitel `redaktionen`) – beta, single player

Elevspil: `redaktionen/index.html` (bygget). Lærerside: `redaktionen/laerer.html` (redigeres direkte).

| Fil | Hvad |
|---|---|
| `DESIGN.md`, `VIDEN.md` | Kravspec og regelgrundlag (hvorfor-kort, tekstretter, forklaringer). |
| `spil_skabelon.html` | Kilden til elevspillet. Rediger HER, ikke i `redaktionen/index.html`. |
| `motor.js` | Mellemrumsmotoren (`parse`, `grade`, `facit`), `tekstretter(tekst, bane, navne)` og trykfejl-jagt. Bruges af både spillet og testene. |
| `build.py` | `python3 build.py` → skriver `../../redaktionen/index.html`. Tager `bank/godkendt_X.json` frem for `bank/X_bank.json`; `bank/historie.json` er valgfri (mangler den, spilles banerne uden spor). Data kodes, så facit ikke står læsbart i kildeteksten. |
| `bank/` | Opgavebanker og historien (skrives af producent/censor). |
| `tools/valider.py` | Formtjek af bankfiler. |
| `test/test_motor.js` | Unit-test: hele banken (facit = rigtigt, ét påkrævet tegn fjernet = forkert, startkomma kræves – `(,)` og `,` virker ens, fælles tegnmenu, gul markering, intet facit i det viste) + 47 tekstretter-sætninger. |
| `test/test_redaktionen.js` + `mock_supabase.js` | Playwright mod falsk Supabase (bygger elevversion + testversion og kører unit-testen): `node test/test_redaktionen.js`. Inkl. "doven elev"-test. |
| `test/index_test.html` | Testversion fra `python3 build.py --test` (med `?test=1`, `window.__rv`). Elevversionen bygges UDEN testkrog. |

## Efter ændringer
1. `python3 build.py` (build afviser klik/stort/afsnit-opgaver uden mindst ét påkrævet tegn)
2. `node test/test_redaktionen.js` (fra denne mappe) – skal ende med "0 FEJL"/kun ✓.

## Lærerens greb
- **Eget login og egne klasser.** Tekstværkstedet har sit eget Supabase-projekt (`tekstvaerkstedet`, https://psrhvryccxezmukmoawk.supabase.co) og deler intet med Stavejagten. Læreren opretter lærerkonto, klasser (navn + klassetrin), elever (kaldenavne + 4-cifrede koder), nulstiller koder og sletter elever/klasser på `redaktionen/laerer.html`. Eleverne får en ny klassekode til Tekstværkstedet.
- Rigtige navne gemmes kun i lærerens browser (localStorage `tekstvaerkstedet-navne-<klasse>`), aldrig på serveren.
- Fremskridt (stjerner, mønter, butik, historie) for loggede ind elever gemmes på serveren (`rv_hent_fremskridt` / `rv_gem_fremskridt`, kolonnen `students.fremskridt`) og følger eleven til en anden computer. Gæster gemmer kun i browseren.

## Åbne punkter
- **Lærerstyring af Din tur** (slå fra / kortere pr. klasse) er udskudt. Din tur er altid til for eleverne. Parameteren `dintur=fra|kort` virker kun i testversionen.
- Butik med ting, der låses op med kapitlerne.
- Facit ligger kodet i siden; en ihærdig elev kan dekode det. På sigt bør facit hentes fra serveren.

## Databasen (projekt `tekstvaerkstedet`, oprettet af lead)
- Tabeller: `classes`, `students`, `answers` (uden spil-kolonne), `rv_tekster`. RLS: læreren ser, retter og sletter kun egne klasser, elever, svar og tekster.
- RPC: `create_class(p_name, p_klassetrin)`, `teacher_add_students(p_class, p_aliases, p_pins)`, `teacher_reset_pin(p_student, p_pin)`, `student_login(p_code, p_alias, p_pin)`, `record_answer(p_token, p_qid, p_bane, p_niveau, p_correct, p_secs, p_context)` (delreglen i `p_context`), `rv_gem_tekst(p_token, p_bane, p_opgave, p_tekst, p_markeringer)`, `rv_hent_fremskridt(p_token)` → jsonb, `rv_gem_fremskridt(p_token, p_fremskridt)` (objekt, maks. 20.000 tegn).
- `test/mock_supabase.js` afviser andre parametre og kolonner – hold den i takt med databasen.

## Holdkamp (`redaktionen/holdkamp/`) – hold à 4, 3 runder à 5 min, highscore
Kravspec: `DESIGN_HOLDKAMP.md`. Byggerapport: `briefs/RAPPORT_HOLDKAMP.md`.

| Fil | Hvad |
|---|---|
| `holdkamp_vaert.html` | Skabelon til lærerskærmen (`redaktionen/holdkamp/vaert.html`). Rediger HER. |
| `holdkamp_elev.html` | Skabelon til elevsiden (`redaktionen/holdkamp/index.html`). Rediger HER. |
| `holdkamp_gulv.js` | v3: det fælles gulv – kort (`lag(k, seed)`, ens hos alle), kollision, `skridt` (bevægelse), `sti` (klik/tryk uden om møbler), `naer` (seddel/kiste/dør/smedje), `tegn` (canvas), trafikbudgetter, Sætningssmedjens 8 emner + ordkort og `farv` (farvet sætning). Indsættes i begge sider. Unit-testes i `test_holdkamp.js`. |
| `build_holdkamp.py` | `python3 build_holdkamp.py` → begge sider. Indsætter `motor.js`, `../../jeopardy/sikker.js`, `holdkamp_gulv.js` (begge), `saetning.js` (kun værten – den bedømmer smedjen; kun `analyser()` bruges), banken (kun klik/stort/afsnit) og `bank/holdmissioner.json` (påkrævet; tjekkes: 4 dele, ≥1 påkrævet tegn pr. del, regler pr. niveau, kode). `--test` → `test/holdkamp/` med testkrog (`?test=1&rs=40&ts=5&ks=1&fk=8` = korte runder, `window.__hk`); testbygget falder tilbage til `test/eksempel_holdmissioner.json`. |
| `test/mock_holdkamp.js` | Falsk Supabase: broadcast mellem faner (kun til abonnerede kanaler, 50–300 ms forsinkelse, REST kan bytte rækkefølge), RPC'erne nedenfor, auth og `classes`. Tæller beskeder som Supabase. |
| `test/test_holdkamp.js` | `node test/test_holdkamp.js` – 1 vært + 8 elever, 3 runder, ca. 2½ min. Skal ende med "0 FEJL". |
| `test/last/test_last30.js` | Lasttest: 30 elever, central måling af beskeder/sek. (skal være under 80). `node test/last/test_last30.js 28 2000 normal` (eller `storm`: alle går hele tiden). Bygger ikke selv – kør `build_holdkamp.py` først. |
| `test/test_rigtig_server.js` | 25 lette klienter mod den rigtige Supabase i 2 min. Kræver net. |

**Spillet:** værten (lærerens browser) er autoritativ. Kanaler: `rvhold-KODE` (værten → alle, signeret med sikker.js: hold, point, ur), `rvhold-KODE-ind` (elever → værten via REST, krypteret, kun værten lytter), `rvhold-KODE-p-ELEVID` (værten → én elev via REST, krypteret til eleven: opgavetekst uden tegn, feedback, ledetråd). Eleven får aldrig facit eller andres ledetråde. Handlinger har et nummer (`aid`) og gensendes hvert 1,5 sek., til værten bekræfter; `seq` på alle elevbeskeder; elever pinger hvert 10. sek. og markeres frakoblet efter 25 sek. – så overtager en makker deres del med det, eleven nåede (kladden sendes med pingen). Dele fordeles kun på elever, der er online ved rundestart; »Forlad kampen« tager eleven af holdet; læreren kan omdøbe (✎) og fjerne (✕) en elev. Værtens ur kører i en Web Worker; værten kan genindlæses midt i en kamp (tilstand i localStorage + `#kode=`). Elever genindlæser med samme id (sessionStorage).

**Point:** egen opgave rigtigt i 1. forsøg 10/15/20 (niveau = runde), holdtekst-del 20 (holdets første forsøg på delen), lås 60 − 10 pr. forkert kode (min. 20). Egne opgaver omregnes til 4 personer for hold med 3 eller 5 (som Kahoots hold-gennemsnit). Tiebreak: flest låse, derefter hurtigst åbnede låse. Tom/ufærdig aflevering tæller som forkert forsøg (0 point).

**Login:** Tekstværkstedets spil (v2) og holdkampen deler `localStorage["rv-token"]` = `{token, alias, klassetrin, udloeber}` (90 min), så eleven kun logger ind én gang. Så logges første forsøg med `record_answer` (qid = bank-id eller `H1-01-D2`, context = delregel).

**Låsen:** koden kan først prøves, når holdet har løst 3 af 4 dele. Højst 5 forsøg pr. hold pr. runde (elimineringslåse 2), og én elev kan højst bruge 2 af dem (elimineringslåse 1). Svar med flere tal afvises. `kodeOK` med `{min: 5, taltPraecist: true, strengAfleder: true}`: tastefejl kun i ord på 5+ bogstaver, tal præcist. Elimineringslåse får `laas.afledere` i build (læst fra opremsningen i låsens tekst); svar, der nævner en afleder eller flere muligheder, afvises.

**RPC'er (projekt `tekstvaerkstedet`, oprettes af lead):** `rv_gem_highscore(p_kamp text, p_klassetrin int, p_hold jsonb)` – kun authenticated; `p_hold` = `[{navn, point, laase}]` → `{ok:true}` (samme `p_kamp` igen erstatter). `rv_hent_highscore()` → `{alle: top 20, uge: top 10 siden mandag}` med `{navn, klassetrin, point, dato}`. Mocken afviser andre holdnavne end de 12 faste.

**Gulvet (v3):** runderne spilles på et fælles canvas-gulv (projektoren viser det hele, eleven ser et udsnit, der følger figuren). Hvert hold har et hjørne med en dør; holdets 4 dele ligger som sedler 📜 rundt på gulvet (alle ser sedlerne, kun ejeren kan åbne sin); egne opgaver ligger i 8 tekstkister 🧰; Sætningssmedjen ⚒ står i midten. Eleven går med piletaster/WASD eller klik/tryk (A*-vej uden om møblerne). Panelet ved siden af gulvet skifter efter, hvad eleven står ved.
- **Døren:** kodefeltet åbner kun, når alle online på holdet står ved døren (værten tjekker med sine egne positioner) og 3 af 4 dele er løst. Et forsøg uden hele holdet afvises og tæller ikke.
- **Sætningssmedjen (runde 3):** holdet får et emne + 6 ordkort og skriver sammen én sætning (mindst 2 ordkort, mindst 2 fra holdet ved smedjen, højst 8 forsøg, 3 sek. imellem). Værten analyserer med `SAETNING.analyser` og giver 10 × konstruktionspoint (1/2/3/5/8) for holdets *bedste* sætning – 0 ved en sikker kommafejl ("Næsten! Tjek kommaet foran …"). Holdet ser sætningen farvet (HS/LS/indskud) med stjerner og retterens beskeder. Projektoren viser kun struktur og stjerner, ikke elevernes tekst.
- **Positioner (dead reckoning):** eleven sender `{t:"pos", ps, pv, g:[x, y, vx, vy, tx, ty]}` kun når retning eller mål ændres (+ hvert 2. sek. under gang), med eget løbenummer `ps` (rører ikke `seq`). Alle (værten og de andre elever) regner figurerne videre med samme `skridt`. Positionen bærer `pv`, så pingen springes over, mens eleven går.

### Supabase-kvoten for 30 elever (gratis: 100 beskeder/sek., 2 mio./md.; 1 besked pr. afsendelse + 1 pr. modtager)
Overskrides 100/sek., afbryder Supabase alle forbindelser i projektet (`tenant_events`). Vi holder derfor spidserne under 80/sek.:
- Hovedkanalen sendes straks kun ved faseskift. Ellers sendes højst hvert 2. sek. i runden og hvert 5. sek. i lobbyen, med hjerteslag hvert 5. sek.
- Private beskeder ved rundestart og "Lav hold" spredes over 3 sek.
- Eleven siger hej efter 0–3 sek. og gensender hvert 3.–5. sek. Eleven er "med", så snart værtens private svar kommer.
- Ping hvert 10.–13. sek. (første ping efter 10 sek.). Frakoblet efter 25 sek.
- Gensend af svar hvert 2.–4. sek. Værten svarer på gentagne hej højst hvert 3. sek.
- Ved rundeslut sendes ingen private beskeder; tavlen tegnes ud fra hovedkanalen.
- **v3 – gulvet:** højst 4 positioner/sek. pr. elev (250 ms), og værten hæver intervallet, når mange går: `interval = gående × 1000 / 6` (højst 5 sek.; × 1,5 når sidste sekund havde over 40 beskeder). Eleven venter mindst det største af nyt og gammelt interval (× 0,9–1,2), så et lavere interval ikke får alle til at sende samtidig.
- **v3 – værten:** den samlede tilstand (med alle positioner) højst 4 gange/sek. (hårdt loft 250 ms), og ved nye positioner højst hvert `(1 + modtagere) / 16` sek. (ca. 1,9 sek. ved 30). Værten tæller selv beskederne (ind = 2, privat = 2, tilstand = 1 + modtagere) og udsætter tilstande, der ikke haster (point, positioner, lobby), op til 2,5 sek., hvis sidste sekund allerede har over 46. I lobbyen venter "du er med"-svaret op til 1,5 sek. ved en join-storm.

**Målt centralt** med `test/last/test_last30.js` (genbrugt fra reviewerens mægler). Opsætningen er 1 vært + 2 rigtige elevsider + 28 lette klienter med samme protokol og tider, og alle 30 trykker "Gå ind" inden for 2 sek. Hvert lette svar tager 8–15 sek.

| Situation | Før (review) | Nu (2 kørsler) |
|---|---|---|
| Join-storm, spids (1 sek.) | 1259 | 65–69 |
| Rundestart, spids | 312–410 | 53 |
| Midt i runden, gennemsnit | 34–43 | 21 |
| Midt i runden, spids | 151–160 | 65–67 |
| Rundeslut, spids | ca. 100 | 45–55 |

Værtens svartid er 200 ms (median) / 290 ms (p95), og ingen elever blev frakoblet. En kamp (ca. 22 min) ≈ 21/sek. × 1320 sek. ≈ **28.000 beskeder** → ca. **70 kampe pr. måned** på gratisplanen.

**v3 med gulvet (19.12.2026)** – samme opsætning; de lette klienter går nu også på gulvet med elevsidens regler. "normal" = hver elev går 2–5 sek. og står 6–20 sek.; "storm" = alle 30 går hele tiden og skifter retning hvert 0,4–1,2 sek. (værste tilfælde). Spids = flest beskeder i ét sek.

| Situation | normal (2 kørsler) | storm (2 kørsler) |
|---|---|---|
| Join-storm, spids | 64–69 | 53–58 |
| Rundestart, spids | 51–53 | 55–59 |
| Midt i runden, gennemsnit | 29–30 | 31 |
| Midt i runden, spids | 71–77 | 75–79 |
| Rundeslut, spids | 39–69 | 55–61 |

Fordeling midt i runden (normal): ind 15/sek. (svar, ping og positioner), hovedkanal 10/sek., privat 5/sek. Svartid 200 ms (median) / 295 ms (p95), 0 frakoblede, ingen konsolfejl. **Ærligt:** spidserne ligger under 80, men tæt på (77 og 79 i de værste kørsler). Spidsen er næsten altid én samlet tilstand (31) + tilfældigt sammenfald af elevernes svar, og de lette klienter svarer hurtigt (hvert 8.–15. sek.). En kamp ≈ 30/sek. × 900 sek. + ca. 15/sek. × 420 sek. ≈ **33.000 beskeder** → ca. **60 kampe pr. måned** på gratisplanen. Ikke kørt mod den rigtige server med gulvet endnu (`test_rigtig_server.js` sender ikke positioner).

**Mod den rigtige server:** `node test/test_rigtig_server.js 25 120` kører live-værtssiden ("Prøv uden login" – ingen highscore) og 25 lette klienter med hver sin forbindelse mod `tekstvaerkstedet` i 2 min (16.12.2026, 2 kørsler):
- alle 25 kom med på et hold (join på ca. 8–9 sek.);
- 0 frakoblede;
- svartid 345 ms (median) / 460–480 ms (p95);
- ingen `tenant_events` eller konsolfejl.

I begge kørsler fik én klient én gang `CHANNEL_ERROR` på begge sine kanaler samtidig (efter ca. 96 sek.) og genforbandt selv. Det var én forbindelse, ikke hele projektet, og det skyldes sandsynligvis testmiljøets proxy. Eleven blev ikke meldt frakoblet.

### Facit i siden (ærligt)
Banken og missionerne (med koder) ligger kodet i `vaert.html`, og en ihærdig elev kan dekode dem i konsollen. Repoet er offentligt, så banken og `holdmissioner.json` kan alligevel læses på GitHub. Vi lægger dem derfor ikke bag lærerlogin. Låsen kræver 3 af 4 løste dele, før koden kan prøves, så den, der snyder, skal stadig arbejde med teksten.
