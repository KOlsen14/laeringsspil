# Review – Tekstværkstedet beta (15.12.2026)

Uafhængig reviewer (spiludvikler af læringsspil + dansklærer/FP9-censor). Jeg har ikke brugt byggerens tests eller testkrog til at spille: mine egne Playwright-scripts finder facit ved at matche den viste tekst mod de dekodede data i `redaktionen/index.html` og klikker som en elev. Der er ikke ændret noget i repoet.

## Ekspertorientering (kilde · sikkerhed)
- **Feedback og instruktionsstøtte øger læringen i spil.** Det gælder især forklarende feedback frem for blot rigtigt/forkert, og når eleven skal handle på den. Kilde: Wouters & van Oostendorp 2013, *Computers & Education* (metaanalyse). Sikkerhed: høj. → "Ret til"-trinnet og hvorfor-kortet er det rigtige greb.
- **Spil giver bedre læring end almindelig undervisning, men er ikke i sig selv mere motiverende.** Motivationen skal designes: progression, meningsfulde valg og belønninger, der bevarer værdien. Kilde: Wouters m.fl. 2013, *J. of Educational Psychology* (metaanalyse). Sikkerhed: høj. → Møntøkonomien er vigtig (se HUL 7).
- **Feedback skal pege frem ("hvad gør jeg nu?").** Den virker dårligt, hvis den er forkert eller tvetydig. Kilde: Hattie & Timperley 2007, "The Power of Feedback". Sikkerhed: høj. → Tekstretterens falske markeringer er et reelt læringsproblem (HUL 3).
- **Elever i 13-årsalderen følger ofte en maskines forslag ukritisk (automation bias).** Et ledende spørgsmål bliver derfor i praksis til en rettelse. Kilde: egen viden og forskning i automation bias, ikke slået op til dette review. Sikkerhed: middel.
- **Et escape room-element motiverer kun, når gåden kræver det faglige og ikke kan gættes.** Kilde: Veldkamp m.fl. 2020 (review af undervisnings-escape rooms), som byggeren også henviser til. Sikkerhed: middel.

## Sådan har jeg testet
Mine scripts ligger i `/tmp/claude-0/s/997892671580/scratchpad/review/` (`lib.js`, `driver.js`, `t2_flow.js`, `t3_retter.js`, `t4_ui.js` og skærmbilleder `*.png`).
- **Gæst 7. kl. har spillet R1→R8 i træk med alle låse.**
  - R1: første tekst fejl → ret til, resten rigtige; spor-spørgsmål først forkert → hint.
  - R2 og R3: rigtigt.
  - R4: fire gange – uden at sætte noget, med startkomma, uden startkomma og blandet.
  - R5: rigtigt.
  - R6 (vælg-bane): hver 3. forkert.
  - R7 og R8: én fejl → ret til.
  - Derudover: alle tre quests mødt, kapitlernes låse 1–4 åbnet, notesbog, butik (køb af hjælp og kasket), genindlæsning.
- **Snydeforsøg:** tilfældige punktummer, gentaget "Tjek igen", volapyk i Din tur, `?test=1&alle=1`.
- **Mobil (390 px), lærersiden uden backend, og 22 egne elevsætninger kørt gennem `tekstretter()`.**
- **Faglig kontrol:** 5 tilfældige opgaver pr. bane (50 i alt) fra den byggede fil, hele historien og trykfejl-jagtens genererede sætninger.
- **Resultat:** ingen sidefejl (`pageerror`) i spillet. De eneste konsolfejl skyldes, at jeg blokerede net til fonts og Supabase. Fremskridt (stjerner, mønter, låse, notesbog) overlever genindlæsning. Man kan ikke sidde fast: efter anden fejl samme sted viser menuen det rigtige tegn, og i vælg-opgaver markeres det rigtige svar.

## MÅL OPFYLDT: Delvist

**Mod Kims ord: 5 af 9 helt, 4 delvist**
| Kims krav | Vurdering |
|---|---|
| Quest-baseret, grammatik i kontekst | Ja |
| Eleven sætter selv punktum, komma, store bogstaver, afsnit i korte tekster | Ja |
| Kan ikke komme videre uden at have arbejdet (behøver ikke være 100 %) | **Delvist** – R4 niveau 1–2 og Din tur kan klares uden arbejde (HUL 1, 2) |
| Lille skriveopgave med indbygget tekstretter, ikke tung | **Delvist** – længden er god, men tekstretteren markerer 7 af 13 korrekte sætninger (HUL 3) |
| Ikke altid "redaktion" | Ja – fem verdener, mange teksttyper |
| Læseforståelse og mellem linjerne fra start | Ja – spor-spørgsmål med læs/mellem/fortolk fra kapitel 1 |
| Mystik/escape room fra start | **Delvist** – historien er god og hænger sammen, men låsene kan gættes på 3 klik (HUL 6) |
| Solidt, og lyst til at spille videre | **Delvist** – stabilt og pænt, men mønterne mister værdi, felterne er usynlige, og stjernerne er grå (HUL 7, 8) |
| Beta single player, let at rette til | Ja – bank-JSON, `motor.js` og `build.py` er adskilt; `?dintur=fra/kort` |

**Mod DESIGN.md: 9 af 13 helt, 4 delvist**
- Helt opfyldt: kerneloop, stjerner 5/7/8, ret til, hvorfor-kort, niveau 1–3, verdenskort, historie/spor/notesbog, butik, quests (mekanik).
- Delvist: låsen ≥60 % (HUL 1), Din tur (HUL 2, 3), trykfejl-jagt fagligt (HUL 4), login/logning/lærerside. De tre sidste kunne ikke verificeres, fordi databasen mangler (HUL 9).

---

## Huller

**HUL 1: R4 niveau 1–2 (og to spor) kan klares uden et eneste klik.**
- Hvor: `bank/godkendt_*.json` + `motor.js` `grade()`.
- Alle 20 R4-opgaver på niveau 1–2 (R4-1-01…R4-2-10), R4-3-05 og sporene S2-3 og S2-4 har kun valgfrie kommaer `(,)`. Derfor er `needed = 0`, og "Aflever" er åben fra start. En tom besvarelse tæller som "uden startkomma", altså fejlfri.
- Reproduceret: gæst 7. kl. → R4 → tryk kun "Aflever" 8 gange → "Fejlfrit! ★★★", 8 af 8, næste kapitel låst op. Det strider direkte mod Kims vigtigste krav, og R4 tester reelt ingenting for de svageste.
- → ALVOR: **blokerer**
- → ANVISNING:
  - (a) **Motor:** I R4 skal eleven først vælge system med en kontakt over teksten: "Jeg bruger startkomma / Jeg bruger ikke startkomma". Aflever er låst, indtil der er valgt. `grade()` bedømmer mod det valgte system (med = alle `(,)` skal sættes; uden = ingen). Låsen bliver så `need = ceil(0.6 × (påkrævede + valgfrie))`, når der er valgt "med", og ellers mindst ét påkrævet komma (se b). Kontakten fjerner også uafgjort-problemet (1 med og 1 uden, hvor spillet vilkårligt kræver, at kommaet fjernes).
  - (b) **Bank:** Hver R4-tekst på niveau 1–2 skal have mindst ét **påkrævet** komma (ledsætning først: *Da …,* / indskudt ledsætning der lukkes / komma foran *men*). 21 tekster plus S2-3 og S2-4 skal skrives om.
  - (c) **`build.py` `tjek()`:** afvis klik-opgaver hvor `needed == 0`.

**HUL 2: Din tur kan klares med volapyk, og fejl giver flere mønter.**
- Hvor: `spil_skabelon.html` `$("wCheck")` og `saveWrite()`.
- Reproduceret: skriv `bla bla bla bla bla bla bla bla` → 2 markeringer → "Det er rigtigt" ×2 → Gem → +10 mønter. En korrekt tekst uden markeringer giver kun +5.
- Kravet er kun ≥ min×4 ord. Antal sætninger tjekkes ikke, og de sikre markeringer ("Starter teksten med stort bogstav?", "Mangler der et tegn til sidst?", "Her begynder en ny sætning. Skal ordet have stort?") kan bare afvises.
- → ALVOR: **vigtig**
- → ANVISNING:
  - (1) Kræv mindst `min` sætningsslut (`/[.?!]["»]?(\s|$)/g`) og mindst `min×3` forskellige ord, før "Tjek min tekst" virker.
  - (2) De tre fælles markeringer er sikre. Vis dem uden knappen "Det er rigtigt", så de skal rettes. Kun regelmarkeringerne (R1–R8) må afvises.
  - (3) Mønter: 5 for at gemme + 5, hvis eleven har rettet mindst én markering. Aldrig flere mønter for flere markeringer.

**HUL 3: Tekstretteren markerer korrekte sætninger (7 af 13 korrekte i min test, 0 missede fejl).**
- Hvor: `motor.js` `tekstretter()`.
- Falske markeringer:
  - R2: *Min far og jeg tog til stranden.* og *Både du og jeg ved godt …* → "Kommer der en ny sætning efter 'og'? Så skal der komma foran."
  - R5: *Tak for maden.* og *Jo mere vi træner, jo bedre …* → "Står 'Tak'/'Jo' for sig selv?"
  - Fælles: *Vi mødes kl. otte* → "Skal ordet have stort?"
  - R1: *Hej Sara, jeg kommer …* og *Kære Ali, vi glæder os …* → "Kunne der stå punktum her?"
- "Min far og jeg …" og "Kære …," er netop det, eleverne skriver i kampreferat og gruppechat. Spørgsmålet "Så skal der komma foran" er ledende, så eleverne lærer forkert komma (*Min far, og jeg tog …*). DESIGN kræver "hellere spørge for lidt".
- → ALVOR: **vigtig**
- → ANVISNING:
  - **R2:** spring over, når der ikke står et udsagnsled i sætningen før *og/men/eller*. Tjek mod en lille verbliste (`er|var|har|havde|kan|skal|vil|gik|kom|tog|fik|blev|så|løb|spiste|spillede|vandt|tabte`) eller endelsen `-ede|-te`. Spring også over, når venstresiden starter med *både*.
  - **R5:** udeluk `for|mere|mindre|bedre|værre|længere` som ord nr. 2 (dækker *Tak for*, *Jo mere*).
  - **Fælles:** spring over efter forkortelser `kl.|fx.|bl.a.|osv.|ca.|nr.|evt.`
  - **R1:** spring over, når segmentet før kommaet starter med `hej|hey|hi|kære|godmorgen|tak`.
  - Tilføj alle 7 sætninger som "skal være umarkeret" i `test/test_motor.js`.
  - Skriv spørgsmålet åbent: "Kommer der et nyt grundled og udsagnsled efter 'og'? Så skal der komma foran – ellers ikke."

**HUL 4: Trykfejl-jagt bruger kommasplejsning som "fejlen" (fagligt forkert ifølge VIDEN §2).**
- Hvor: `motor.js` `trykfejl()`, gren `src === "R1"`. Den bruges i R1, R6 og R8.
- Reproduceret i R8: facit-"fejlen" var *Første mand løber hen til keglen og tilbage igen, derefter giver han stafetten videre.*
- VIDEN §2 siger udtrykkeligt, at komma mellem to helsætninger ikke er entydigt forkert efter DSN. Derfor tilbyder R1 ikke komma, og tekstretteren må kun spørge. Questen erklærer det for en fejl og skriver "Den sætning er faktisk rigtig" om de andre.
- → ALVOR: **vigtig** (fagligt)
- → ANVISNING: I R1-grenen laves fejlen ved at **fjerne slutpunktummet og bogstavet i næste sætning**, så to sætninger løber sammen uden tegn (*… og tilbage igen derefter giver han …*), eller ved at skifte `?` ud med `.` i et direkte spørgsmål. Aldrig komma. Tilføj en unit-test, der sikrer, at R1-trykfejl aldrig indeholder komma.

**HUL 5: R3 straffer blandet startkomma, før startkomma er undervist (R4).**
- Hvor: `motor.js` `grade()`, systemreglen gælder alle baner + bank R3 niveau 3.
- R3-3-01, -03, -05, -08 og -09 har ≥2 valgfrie kommaer. Sætter eleven kun det ene (fx *Hunden, der fandt …* men *fortalte at …*), bliver det "Vælg ét system og hold det". Hverken R3's hvorfor-kort eller opgavetekst nævner startkomma. 8.-klasser starter R3 på niveau 2 og når hurtigt niveau 3.
- → ALVOR: **vigtig**
- → ANVISNING: Systemreglen skal kun gælde R4: `grade(m, ans)` får `strengtSystem = m.bane === "R4"`. I andre baner bedømmes hvert `(,)` som "begge dele rigtigt". Alternativt fjernes det andet `(,)` i de fem R3-tekster.

**HUL 6: Kapitlernes låse kan gættes på højst 3 klik, og låsen viser ikke de afgørende spor.**
- Hvor: `lockQuiz()` + `historie.json`.
- Låsen er et valg mellem 3 med hint og ny chance, så "Kombinér sporene" kan omgås ved at klikke sig igennem (kun 20 mod 5 mønter i forskel).
- I lås 1 viser "Dine spor" kun svarene på spørgsmålene. "Arbejdet på stedet går i gang tidligt om morgenen" peger lige så meget på *Bageriet* som på *Avisen*, og den afgørende detalje (*blæk og nyt papir*, S1-4) står kun i notesbogen, som ikke kan åbnes, mens låsen er fremme.
- DESIGN beskriver selv låsen som "kode af 3–4 tegn/ord samlet fra sporene" (Mysteriet), men historieformatet siger valg mellem 3. Det er en uoverensstemmelse i specifikationen.
- → ALVOR: **vigtig** (det er kernen i escape room-følelsen)
- → ANVISNING:
  - (1) Lav låsen som et **kodefelt**: eleven skriver ordet/navnet (fx AVISEN, KORREKTURLÆSER, ELLEN VINTER), sammenlignet uden store/små bogstaver og accenter. Efter 2 forkerte vises hint, efter 3 vises et valg mellem 3 (så ingen sidder fast).
  - (2) Vis hele spor-teksten (eller nøglesætningen) under "Dine spor", ikke kun svaret, og lad 📓 kunne åbnes fra låsen.
  - (3) Ret DESIGN.md, så de to afsnit siger det samme.

**HUL 7: Møntøkonomien går i stykker efter få baner.**
- Hvor: `MULT`, quests og `LOOK`-priser.
- Efter 8 baner havde min gæst 1.663 mønter. Alt i butikken koster tilsammen 840 og kan købes efter ca. 4 baner. Derefter er mønter kun hjælp til 25 stk., og belønningen mister sin værdi midt i forløbet (Wouters m.fl. 2013: motivation skal designes).
- → ALVOR: **vigtig** (for "lyst til at spille videre")
- → ANVISNING:
  - Del mønterne med ca. 3 (niveau 1/2/3 = 3/5/7; quests 5; spor 3; lås 10).
  - Udvid butikken med flere trin pr. verden (fx et redaktørkontor, der får nye ting pr. løst kapitel; dyre ting til 300–500).
  - Lås nogle ting op med kapitlerne i stedet for mønter, så mysteriet også belønnes.

**HUL 8: Mellemrummene er usynlige, små på touch, og stjernerne er grå.**
- Hvor: CSS `.gap` og `.bigstars`.
- Før eleven klikker, er et mellemrum en gennemsigtig knap på 16×30 px. Man ser kun ord med ekstra luft (`R1_fresh.png`), og på touch er der ingen hover, der viser dem.
- Slutskærmens stjerner er i tekstfarven (rgb 29,43,83), ikke guld (`R1_end_late.png`). Det er netop belønningsøjeblikket.
- Toasten "Niveau op …" lægger sig oven på mønttælleren.
- Bane-koder "R1 · …" siger ikke en 13-årig noget.
- → ALVOR: **vigtig** (mellemrum) / **kosmetisk** (resten)
- → ANVISNING:
  - `.gap{min-width:22px;height:34px;border:2px dotted color-mix(in srgb,var(--muted) 45%,transparent)}` og `@media (pointer:coarse){.gap{min-width:30px;height:40px}}`.
  - `.bigstars span{color:#f2c230;text-shadow:0 3px 0 #1d2b53}` for fyldte stjerner, og tomme i `var(--muted)`.
  - Flyt `.flash` til `top:70px`.
  - Vis "Bane 1" i stedet for "R1" på kortet. Koden kan blive stående i lille skrift til læreren.

**HUL 9: Login, logning og lærerside kan ikke virke endnu (databasen mangler), og lærersiden går ned uden Supabase.**
- Hvor: Supabase + `redaktionen/laerer.html:113`.
- Byggerens rapport siger selv, at `answers.spil`, `p_spil` i `record_answer`, `rv_gem_tekst` og `rv_tekster` ikke findes. Jeg har ikke kunnet verificere login og lærerside mod rigtige data.
- Lærersiden kaster `TypeError: Cannot read properties of undefined (reading 'createClient')`, hvis CDN'et er blokeret (skolenet). Spillet håndterer det pænt, men lærersiden gør ikke.
- → ALVOR: **blokerer** før brug med login i klassen; **ikke** for afprøvning som gæst.
- → ANVISNING:
  - Kør migrationen (kolonne `spil` + whitelist R1–R10, RPC `rv_gem_tekst`, tabel `rv_tekster` med RLS) og test med én rigtig klasse, før eleverne logger ind.
  - I `laerer.html` linje 113: `const sb = window.supabase ? window.supabase.createClient(...) : null;` og vis "Ingen forbindelse til serveren", når `sb` er `null`.

**HUL 10: Testkrogen åbner facit og alle baner for alle.**
- Hvor: `spil_skabelon.html` linje 198 og 744.
- `…/redaktionen/?test=1&alle=1` låser alle 10 baner op, og `window.__rv` giver facit (`__rv.facit()`, `__rv.T.o.facit`). Bekræftet i den publicerede fil. Sådan en URL spreder sig hurtigt i en klasse.
- → ALVOR: **vigtig**
- → ANVISNING: Lad `build.py` fjerne testblokken i produktion (marker den med `/*TEST*/ … /*/TEST*/`, og fjern den, medmindre `--test`). Testen bygger sin egen fil med `--out` som i dag.

**HUL 11: R1 afslører sætningsstart ved "I".**
- Hvor: `motor.js` `names()`.
- "I" (fra *I går*, *I morges*) ender i navnelisten, fordi ordet står med stort uden for sætningsstart i banken. I R1-2-01, R1-3-02 og R1-3-10 står *I* derfor med stort midt i den ellers små tekst og viser, hvor en sætning begynder.
- → ALVOR: **kosmetisk**
- → ANVISNING: Udeluk navne på ét bogstav og pronomenet *I* i `names()`: `if (c.length > 1 && c !== "I") s.add(c)`.

**HUL 12: Menuen på mobil dækker linjen under.**
- Hvor: `clickGap()`.
- På 390 px lægger tegnmenuen sig over næste linjes ord (`mobile_menu.png`). Spillet er primært til PC, men tablets bruges.
- → ALVOR: **kosmetisk**
- → ANVISNING: Placér menuen over mellemrummet, hvis `r.bottom + menuhøjde > innerHeight`. Ellers kan teksten få `padding-bottom:56px`.

---

## Faglig stikprøve (50 opgaver, 5 pr. bane, fra den byggede fil)
- **Alle 50 er fagligt korrekte og entydige, og forklaringerne er under 25 ord uden at afsløre løsningen.** Det gælder R1–R10 inkl. replikker (komma inden for anførselstegnet, ingen forkerte svar med komma udenfor), R7 (*nytårsaften*, *jeg*, dyrenavn *Bølle*) og R9/R10 (betydningen bevares/ændres, tiltale vs. opremsning).
- **Tre af dem har et designproblem, ikke en faglig fejl:** R4-1-02 og R4-2-05 har ingen påkrævede tegn (HUL 1), og R3-3-05 rammes af systemreglen (HUL 5).
- **Historien:** sammenhængende, aldersvarende og afsløringen er fair (rød kuglepen, kiosk, mormor, korrekturlæser).
  - Lille ting: S1-4 ("Hvem låste kiosken?" → *Astas mormor*) kræver, at eleven ved, at fortælleren er Asta. Det står kun i kapitelintroen. Overvej "Jeg, Asta, hilste på Viggo …".
- **Trykfejl-jagt:** R1-grenen er fagligt forkert (HUL 4). R2–R5-grenene gav korrekte "fejl" i mine kørsler (*Ja vi vil …*, *Arrangøren der har haft travlt hele ugen håber …*).

## GODKENDT UÆNDRET
- Mellemrumsmotoren for R1, R2, R3, R5, R7 og R8 (parse/grade/facit), inkl. automatisk stort bogstav i R1 og at fjernede tegn ikke står i DOM.
- Låsen ≥60 % i R1–R3, R5, R7 og R8 (tilfældige punktummer åbner Aflever, men giver ingen stjerner, så stjerner kræver rigtigt arbejde).
- Ret til-flowet: røde felter, venlig "Næsten!", forklaring uden løsning, rigtige tegn vist efter 2. fejl, kun første forsøg tæller. Man kan ikke sidde fast.
- Vælg-opgaver (R6/R9/R10): rigtigt svar markeres efter 2 forkerte.
- Stjerner 5/7/8, oplåsning af næste bane, kapitellås før næste verden, finalen.
- Historien, kapitelintroerne, spor-spørgsmålene med hint (ny chance, ingen straf) og notesbogen.
- Hvorfor-kortene: korte, rigtige og med eksempel, kan åbnes igen.
- Verdenskortet med fem verdener og egne motiver, sætningsprikker med stiplede spor-pladser.
- Quests Deadline og Scoop, butik/avatar, lyd til/fra, lagring i try/catch og fremskridt efter genindlæsning.
- `build.py`-kæden og opdelingen bank/motor/skabelon, som gør spillet let at rette til.
- Ingen vandret scroll på 390 px og ingen JS-fejl i spillet.
