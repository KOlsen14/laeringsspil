# Byggeopgave: Tekstværkstedet – beta (single player)

Du bygger et nyt læringsspil i repoet /home/claude/laeringsspil. Læreren (Kim) er ikke programmør, og eleverne er 13–14 år. Alt UI på dansk.
Start med en hurtig ekspertorientering: søg kilder om området (fx spildesign for læringsspil, Blooket/escape room-mekanik), før du bygger, og angiv kilde og sikkerhedsgrad i din rapport.

## Læs først
- `udvikling/redaktionen/DESIGN.md` (hele designet – det er din kravspec), `VIDEN.md` (til hvorfor-kort og tekstretterens regler).
- Skill-fundamentet: `udvikling/README.md`, `udvikling/stavejagten/SCHEMA.md`, og som stil- og kodereference `talloebet/index.html` (baner A→B, stjerner, mønter, butik, verdener) og `stavejagten/index.html` + `stavejagten/laerer.html` (login, record_answer, lærerens opsamling). Læs kun det, du har brug for.
- Bankdata: `udvikling/redaktionen/bank/*_bank.json` (rå) og `godkendt_*.json` (når de findes) + `historie.json` (når den findes). Byg mod det, der findes nu; build.py skal foretrække `godkendt_X.json` frem for `X_bank.json` og klare at historie.json mangler (så spilles banerne uden spor).

## Leverancer
1. `udvikling/redaktionen/spil_skabelon.html` + `udvikling/redaktionen/build.py` → skriver `redaktionen/index.html` (én fil, data indsat, supabase-js UMD 2.45.4 fra jsdelivr).
2. `redaktionen/laerer.html` (redigeres direkte): lærerlogin (samme Supabase Auth som stavejagten/laerer.html), vælg klasse, opsamlingskortet for `spil='redaktionen'` (fokusområder: laveste % med mindst 20 svar fra mindst 3 elever; styrker; alle baner R1–R10; hold til Grammatip: elever under 60 % med mindst 6 svar; elevprofiler; udskrift og CSV) + "Elevernes egne tekster" (tabellen rv_tekster). Klasser/elever oprettes på stavejagtens lærerside – link dertil. Rigtige navne kun fra lærerens localStorage som i stavejagten.
3. Forsiden `index.html` i repoets rod: nyt kort "Tekstværkstedet (beta)" under "Komma og tegnsætning".
4. `udvikling/redaktionen/test/` med mock-Supabase og Playwright-test (`node test/test_redaktionen.js`) + `udvikling/redaktionen/README.md`.

## Spilmotor – krav
- Mellemrumsmotor: tokenisér teksten; fjern banens tegn; eleven klikker et mellemrum og vælger tegn i en lille menu (R1: intet/punktum/?/! – ikke komma; R2–R5: intet/komma). Stort bogstav efter punktum/?/! sættes automatisk i R1. `(,)` = valgfrit; eleven skal være konsekvent i hele teksten (alle eller ingen) – blandet = forkert med forklaringen "Vælg ét system og hold det". R7: alle ord vist med lille, klik ord for at give stort. R8: klik mellem sætninger for at sætte ¶ (viser linjeskift). Vælg-opgaver: tre kort.
- Ingen tegn, der allerede er fjernet, må kunne ses i HTML/DOM før aflevering (ingen snyd med "inspicér").
- Låsen: "Aflever" er låst til eleven har sat ≥60 % af de krævede tegn (se DESIGN). "Ret til"-trinnet efter feedback som i DESIGN. Point/niveau/logning kun på første forsøg.
- Baner A→B: 8 tekster (+2 spor fra historie.json på position 3 og 7, med spørgsmål bagefter), stjerner 5/7/8, verdenskort med 5 verdener med hver sin karakter (egne farver, baggrundsmotiv i SVG/CSS, ikon), lås op med stjerne, hvorfor-kort før første tekst, quests (Deadline, Scoop, Trykfejl-jagt) tilfældigt, mønter og butik (localStorage, try/catch), niveau 1–3 pr. bane (4 af 5 op, ≤1 af 5 ned) – lokalt for gæster, fra serveren (`record_answer` svar) for loggede ind. Valg af klassetrin 7/8 for gæster (fra login ellers).
- Historien: intro-skærm om Skyggen, kapitelintro pr. verden, spor-spørgsmål (ny chance med hint ved fejl), lås efter verdens anden bane, slutning. Detektiv-notesbog (sporene samlet, kan åbnes når som helst).
- Din tur: skriveopgave sidst i hver bane + verdensopgave (længder som i DESIGN) med indbygget tekstretter (regelbaseret, i en egen JS-funktion `tekstretter(tekst, bane)` der returnerer markeringer {start, slut, spørgsmål}). Eleven tager stilling til hver markering. Gem via `rv_gem_tekst(p_token, p_bane, p_opgave, p_tekst, p_markeringer)` for loggede ind. Lav 20+ unit-tests af tekstretteren (rigtige og forkerte elevsætninger) i test-mappen – den skal hellere spørge for lidt end markere korrekte sætninger forkert.
- Login: klassekode + kaldenavn + kode via `student_login` (som stavejagten), eller gæst. Logning: `record_answer({p_token,p_qid,p_bane,p_niveau,p_correct,p_secs,p_context,p_spil:'redaktionen'})`. Spor-spørgsmål logges ikke i beta.
- Lyst til at spille videre: tydelig progression, små animationer, lyd kan slås fra, ingen ventetid, fejl er ikke pinlige (ingen rød skærm, venlig tone). Mobil/PC – primært PC.
- Stil: følg repoets visuelle sprog (Nunito/Patrick Hand som forsiden), lys/mørk tilstand.

## Test (skal virke før du er færdig)
- `bash udvikling/stavejagten/chkjs.sh <fil>` på alle sider.
- Mock-Supabase (efter mønstret i `udvikling/stavejagten/test/`): afviser ukendte parametre, samme dataformer som serveren (record_answer → {lvl,msg}; student_login som SCHEMA.md), tilfældig forsinkelse.
- Playwright: gæst spiller en hel bane i R1, R4 (både med og uden startkomma, og blandet = forkert), R7, R8 og en vælg-bane; låsen virker; ret til virker; stjerner; næste bane låses op; logget ind elev logger svar med p_spil; lærersiden viser opsamling og tekster mod mock; ingen konsolfejl. Unit-test af mellemrumsmotoren mod HELE banken: for hver opgave giver facit = rigtigt, og fjernes ét påkrævet tegn = forkert.
- Commit IKKE og push IKKE – lead gør det efter review.

## Rapport
Skriv `udvikling/redaktionen/briefs/RAPPORT_BYG.md`: hvad er bygget, hvordan testet (kun påstande en test beviser), kendte svagheder. Svar lead med filstier + 5 linjer.
