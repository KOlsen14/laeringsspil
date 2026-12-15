# Rapport – byg af Tekstværkstedet beta (15.12.2026)

## Bygget
- `udvikling/redaktionen/motor.js` – mellemrumsmotor, tekstretter, trykfejl-generator (fælles for spil og test).
- `udvikling/redaktionen/spil_skabelon.html` + `build.py` → `redaktionen/index.html` (én fil, supabase-js 2.45.4 fra jsdelivr, bank+historie kodet med xor/base64).
- `redaktionen/laerer.html` – lærerlogin, klassevalg, opsamling for `spil='redaktionen'` (fokus ≥20 svar fra ≥3 elever, styrker, alle R1–R10, Grammatip-hold <60 % med ≥6 svar, elevprofiler, udskrift, CSV), "Elevernes egne tekster" fra `rv_tekster`, elevliste med navne fra lærerens localStorage (samme nøgle som Stavejagten).
- Forsiden `index.html`: kort "Tekstværkstedet (beta)" under Komma og tegnsætning.
- `udvikling/redaktionen/test/` (mock + Playwright + unit) og `udvikling/redaktionen/README.md`.
- Spillet: login/gæst (7./8. kl.), verdenskort med 5 verdener (egen farve, CSS-motiv, ikon, kapiteltitel), hvorfor-kort, 8 tekster + 2 spor (pos. 3 og 7), lås ≥60 %, ret til (2. fejl samme sted → rigtige tegn markeres i menuen), stjerner 5/7/8, quests (Deadline/Scoop/Trykfejl-jagt, én pr. bane tilfældigt), mønter + butik (kasket, briller, kop, hjælp), niveau 1–3 (lokalt / fra `record_answer`), lyd til/fra, Skyggen-intro, kapitelintro, spor-spørgsmål med hint, lås efter verdens 2. bane, finale, notesbog, Din tur med tekstretter og `rv_gem_tekst`.
- Lead-ændring indarbejdet: R1-menu = intet/punktum/?/! (intet komma); tekstretteren spørger kun "Kunne der stå punktum her?" ved komma mellem sætninger.

## Testet (påstande bevist af test – `node test/test_redaktionen.js`: 84 ✓, 0 fejl, 5 kørsler i træk; unit: 2668 tjek)
- Hele banken (314 opgaver inkl. spor): facit = rigtigt (med og uden startkomma), hvert påkrævet tegn fjernet = forkert, blandet startkomma = forkert, intet fjernet tegn i den viste tekst, tom besvarelse låst.
- 47 tekstretter-sætninger (rigtige umarkerede, forkerte markeret) + navneliste (R7).
- Gæst R1 med rigtige DOM-klik: ingen . ? ! eller facit-attributter i DOM, lås, menu, automatisk stort bogstav, venlig feedback uden løsning, ret til, kun første forsøg tæller, Din tur (for kort afvises, 3 markeringer, Gem låst indtil stillingtagen), 7/8 = 2 stjerner, R2 låses op; R2 → verdensopgave → kapitlets lås (fejl giver hint) → R3 starter; spor-spørgsmål med hint; notesbog.
- R4 med og uden startkomma = rigtigt; blandet = forkert med "Vælg ét system". R7, R8 og R6 (vælg, to fejl → rigtige vises) som hele baner. Alle tre quests mødt.
- Logget ind: forkert kode → fejl; 8 × `record_answer` med `p_spil='redaktionen'` + delregel i `p_context`; `rv_gem_tekst`; mocken afviser ukendte/manglende parametre (0 afvist).
- Lærerside mod mock: fokus, styrker, hold, profiler, alle baner, stavejagt-svar udeladt, tekster med gul markering, rigtige navne, CSV, tom klasse. Ingen konsolfejl. chkjs OK på alle tre sider. Kildeteksten indeholder ikke facit.

## Rettelse efter review (ustabil test)
- Lærersiden havde et rigtigt kapløb: `load()` er asynkron, og et ældre kald (forrige klasse/periode) kunne blive færdigt sidst og overskrive visningen; testen ventede desuden kun på opsamlingen, ikke på teksterne. Rettet med et løbenummer pr. load (gamle svar kasseres), og siden sætter `#vClass[data-klar]`, når alt er tegnet. Testen venter på det og tjekker, at et klasseskift viser den nye klasse.
- To tilfældigheder i testen: hvilke quests der dukker op (nu styret med `?test=1&quest=…`), og at R4-tjekket af blandet startkomma kunne ramme en sportekst, der ikke tæller med i stjernerne.
- Hele testen er kørt 5 gange i træk: 84 ✓ og 0 fejl hver gang.

## Runde 2: rettelser efter REVIEW_BETA.md (alle 12 huller)
| Hul | Rettelse | Bevist af test |
|---|---|---|
| 1 R4 uden arbejde | Eleven vælger "Med/Uden startkomma" (knapper over teksten). Aflever er låst indtil da, og teksten bedømmes mod det valgte system. `build.py` afviser klik/stort/afsnit-opgaver (også spor) uden påkrævet tegn. R4-teksterne er skrevet om af en anden agent. | unit: alle 314 opgaver har ≥1 påkrævet tegn, R4 er låst uden valg, og tom tekst er låst med begge systemer. PW: R4 med/uden/blandet. Doven elev: tom R4 kan ikke afleveres. |
| 2 Din tur | Kræver mindst det antal sætninger, rammen kræver (slut-tegn), og mindst min×3 forskellige ord. Volapyk afvises (`M.volapyk`). Stort begyndelsesbogstav og slut-tegn er sikre fejl uden "Det er rigtigt". Mønter: 5 + 5, hvis eleven har rettet noget. | PW: for få sætninger, sikker fejl kan ikke afvises, +10, tre slags volapyk og én lang sætning uden tegn bliver afvist. |
| 3 Tekstretter | Reviewerens regler (verbum på venstresiden, både, Tak for/Jo mere, forkortelser, hilsner). Alle spørgsmål er neutrale ("Starter der en ny sætning her? Hvis ja, hvilket tegn passer?"). | unit: reviewerens 21 sætninger (0 falske, 0 missede) + tjek af at ingen spørgsmål er ledende. |
| 4 Trykfejl | R1: to sætninger løber sammen uden tegn, eller ? → . Aldrig komma. | unit: 400 genererede quests, R1 uden komma. |
| 5 R3 | Systemreglen gælder kun R4. | unit. |
| 6 Låse | Kodefelt (tolerant over for store/små bogstaver, accenter, mellemrum og 1 tastefejl). Hint efter 2 forkerte, første bogstav og længde efter 4. Ingen multiple choice. Låsen viser hele spor-teksterne og har knappen "Tilbage til kortet". `historie.json`: KUN `laas` ændret (felt `kode`). Lås 1: kun Avisen passer med både "tidligt hver morgen" og "blæk og nyt papir" (Bageriet er fjernet fra mulighederne). Lås 3 = Bent og lås 4 = tolv, så eleven skriver en kode og ikke en hel sætning. DESIGN.md er opdateret. | PW: hint, tastefejl, 6 gæt åbner ikke, verden 2 forbliver låst. unit: alle låse har kode og hint. |
| 7 Mønter | 5/8/10 pr. tekst, trykfejl 8/3, spor 5/2, lås 10/3, Din tur 5(+5), ingen tidsbonus. | – (ikke testet økonomisk) |
| 8 UI | Synlige stiplede mellemrum (22×34, touch 30×40), guldstjerner, toast på 70 px, "Bane N" på kortet. | skærmbillede 390 px |
| 9 Lærerside | Tåler at Supabase ikke kan hentes og viser en venlig besked. | PW: uden CDN ingen sidefejl. |
| 10 Testkrog | `/*TEST*/…/*/TEST*/` fjernes af `build.py` (elevversionen), og `--test` skriver `test/index_test.html`. | PW: elevversionen har ingen `__rv`/`test=1`, og `?alle=1` låser ikke op. |
| 11 "I" | Ord på ét bogstav og "I" er udeladt af navnelisten. | unit. |
| 12 Mobilmenu | På smal skærm/touch er menuen et fast felt i bunden, og mellemrummet rulles op over det. På PC vises menuen over mellemrummet, når der ikke er plads under. | skærmbillede |

Test: `node test/test_redaktionen.js` 3 kørsler i træk med 111 ✓ og 0 fejl (inkl. "doven elev": aflever uden arbejde, tvunget klik, R4 tomt/uden valg, volapyk, gæt på lås, låst verden). Unit: 3647 tjek.

Stadig åbent: databasen (se nedenfor). Butikken bør på sigt have flere trin og ting, der låses op med kapitlerne (HUL 7, anden del), og det er ikke bygget. S1-4 nævner stadig ikke, at fortælleren er Asta. Det ligger i spor-teksten, som jeg ikke måtte røre.

## Runde 3: eget Supabase-projekt (Kims beslutning)
- Spil og lærerside bruger projektet `tekstvaerkstedet` (psrhvryccxezmukmoawk) med publishable key. `p_spil` er fjernet. Lærersiden filtrerer ikke længere på `spil`.
- `redaktionen/laerer.html` er selvstændig:
  - opret lærerkonto og log ind
  - opret klasse (navn + klassetrin)
  - tilføj elever med autogenererede kaldenavne og 4-cifrede koder, plus liste til CSV og print
  - rigtige navne gemmes kun i `localStorage` (`tekstvaerkstedet-navne-<id>`)
  - nulstil kode, slet elev og slet klasse (bekræftes ved at skrive klassens navn)
  - "Vis koden på tavlen" i fuld skærm
  - opsamling og elevtekster som før
  - intet link til Stavejagten
- Mocken matcher de nye signaturer præcist. Den afviser ukendte og manglende parametre og ukendte kolonner i select/eq/order, og den efterligner ON DELETE CASCADE.
- Forside, README og DESIGN.md siger nu, at Tekstværkstedet har eget login og egne klasser, og at eleverne får en ny klassekode.
- Test: `node test/test_redaktionen.js` er kørt 4 gange i træk med 122 ✓ og 0 fejl. Det inkluderer doven elev og lærerens administration: opret klasse, tavle, 3 elever, at navne ikke sendes til serveren, ny kode, slet elev og slet klasse.
- Ikke testet mod den rigtige database (kun mod mocken). Første rigtige prøve: opret en testklasse på lærersiden, log en elev ind, og spil én bane.

## Runde 4: rettelser efter REVIEW_BETA_2.md + fremskridt på serveren
- **HUL 13 (sikre markeringer):**
  - Kun to ting er sikre: lille første bogstav (når teksten starter med et bogstav), og at teksten slutter uden `. ? !` (afsluttende `" » « ” ' )` er godkendt).
  - Stort efter punktum er nu et spørgsmål. Det springes helt over efter ordenstal/datoer, en udvidet forkortelsesliste og forbogstaver.
  - Tekst, der starter med tal, og replikker i »…« og "…" markeres ikke.
- **HUL 14 (spørgsmål):**
  - R2: kræver et udsagnsled efter *og + grundled*, og at venstre side (efter et evt. ledsætningsord) selv har et udsagnsled.
  - R4: tæller kun *at/om* + grundled, ikke navneform (*håber at vinde*).
  - R5: *Jo …ere/før/flere* springes over.
  - Reviewerens 15 korrekte + 11 forkerte sætninger og 8 ekstra (ordenstal, kr., min., Kbh., kl., replikker) ligger i unit-testen: 0 falske markeringer, og 10 af 11 forkerte fanges. Den missede er en opremsning uden komma, som bevidst ikke tjekkes.
- **HUL 2 (Din tur):**
  - Afviser kopi af opgavetekst, hvorfor-eksempel og banktekster (`M.kopi`, ≥50 % ord-tripler).
  - Afviser et gennemsnit på under 4 ord pr. sætning, og sætninger tælles uden ordenstal og forkortelser (`M.saetninger`).
  - +5 kun for at rette et regelspørgsmål (ingen møntfarm).
  - `dintur` virker kun i testversionen. Lærerstyring er skrevet som åbent punkt i README.
- **HUL 6a+b (låse):**
  - Låste verdener vises som "???" (grå, 🔒).
  - `kodeOK` godkender korte svar (≤6 ord), der indeholder en kode som hele ord. Svaret afvises, hvis det også nævner en afleder.
  - `kode`-lister med synonymer er udvidet i `historie.json` (kun `laas`).
- **HUL 15/16 (kosmetisk):**
  - Låseteksten står i et kontrastfelt.
  - Toasten ligger nederst og dækker ikke overskriften.
  - Finalelåsens knap er synlig efter bane 10.
  - R4-3-03 er ikke rørt (bankfil, lead).
- **Fremskridt på serveren:**
  - Loggede ind henter fremskridtet med `rv_hent_fremskridt` ved login og fletter det med det lokale: flest stjerner pr. bane, historien lægges sammen, resten fra den side, der har flest stjerner.
  - `rv_gem_fremskridt` kaldes efter hver gemning (forsinket 0,7 s), straks efter en bane og en lås og ved log ud. Det, der gemmes, er under 20.000 tegn, og `seen` gemmes ikke.
  - Gæster gemmer kun i localStorage.
  - Mocken er udvidet. Test: ny browser ("anden computer") får stjerner og mønter tilbage, og en fletning bevarer en lokal bane med flere stjerner.
- **Test:** `node test/test_redaktionen.js` er kørt 3 gange i træk med 136 ✓ og 0 fejl. Det inkluderer doven elev: kopieret opgavetekst, eksempel, banktekst og etordssætninger afvises, ordenstal/kr. kan gemmes, og kortet viser "???". Unit: 3712 tjek.

## Kendte svagheder / afhængigheder
- Databasen er oprettet af lead i eget projekt (se Runde 3). Spillet er kun testet mod mocken.
- Serverens niveau bruges kun, når `record_answer` returnerer `msg` (op/ned) eller banen ikke har et lokalt niveau – så 8. kl.'s startniveau 2 ikke nulstilles af serverens standard 1.
- Kodningen af data er tilsløring, ikke sikkerhed: en ihærdig elev kan stadig dekode data i kildeteksten (testkrogen er dog fjernet).
- R1 viser sætningsstart med lille bogstav; navne genkendes kun, hvis de står med stort midt i en sætning et sted i banken.
- Anden bane i hver verden har verdensopgaven som Din tur (i stedet for to skriveopgaver i træk). Din tur kan springes over ved genspil.
- Tekstretteren er bevidst forsigtig (R1 kun komma + pronomen + ikke sige-verbum; R2 kun og/men/eller + jeg/du/han/hun/vi/man; R5 kun svarord; ingen opremsningstjek).
- Spor-spørgsmål og trykfejl-jagt logges ikke (beta). Kun testet i Chromium; ikke testet mod rigtig Supabase.

## Ekspertorientering (kilder, sikkerhed)
- Blooket-modes og belønningsløkker (help.blooket.com "Game Overview: Study"; TCEA-blog) – middel: korte runder, quests som bonus.
- Undervisnings-escape rooms: gåder skal være bundet til læringsmålet (Veldkamp 2022, Utrecht-afhandling; Sustainability 13(8):4587 systematisk review) – middel/høj.
- Regelindhold: VIDEN.md (DSN/RO 5. udg.). WebFetch blev ikke brugt; kun WebSearch + egen viden.
