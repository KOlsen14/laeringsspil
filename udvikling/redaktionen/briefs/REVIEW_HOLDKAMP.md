# Review – Tekstværkstedets Holdkamp (uafhængig reviewer, 16.12.2026)

Testet: de bygget live-filer `redaktionen/holdkamp/vaert.html` + `index.html`. Et genbyg til /tmp er byte-identisk med dem, så de stemmer med skabelonerne. Jeg har brugt min egen Playwright-opsætning og min egen mock (se Testmiljø). Repoet er ikke ændret: Jeopardy- og v2-testene kørte på en kopi i /tmp.

**Dom: IKKE klar til en klasse endnu.** To huller blokerer (1 og 2). Begge kan rettes med små ændringer. Hul 3 skal måles mod den rigtige server, før kampen spilles med 25–30 elever.

## Ekspertorientering (kilder og sikkerhed)
- **Supabase Realtime, gratisplanen:**
  - Grænserne er 200 samtidige forbindelser, 100 beskeder/sek. og 100 kanal-joins/sek.
  - Går trafikken over grænsen, **afbryder Realtime forbindelserne i projektet** (fejlen `tenant_events`), og klienten genforbinder, når trafikken falder.
  - Kilde: https://supabase.com/docs/guides/realtime/limits. Sikkerhed: høj (officiel dok.). Hvordan grænsen måles (glidende vindue eller gennemsnit), står ikke i dokumentationen: middel.
- **Sådan tælles beskeder:**
  - Broadcast tæller 1 besked for afsenderen plus 1 pr. modtager.
  - Gratisplanen giver 2 mio. beskeder pr. måned.
  - Hvordan REST-afsendelser tælles, står ikke eksplicit.
  - Kilde: https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages. Sikkerhed: høj (REST-delen: middel).
- **"Never trust the client":**
  - Gå ud fra, at hver klient og hver pakke kan være manipuleret.
  - Serveren skal validere hver kommando og have nedkøling/rate limiting på kommandoer.
  - Kilde: https://gamedeveloper.com/business/never-trust-the-client-simple-techniques-against-cheating-in-multiplayer-and-spatialos. Sikkerhed: middel-høj (fagartikel).
- **Kooperativ læring:**
  - Positiv gensidig afhængighed ("lykkes eller fejler sammen") og individuelt ansvar ("ingen kan blaffe på de andres arbejde") er grundelementer.
  - En lås, der kan åbnes uden alle brikker, fjerner netop den afhængighed.
  - Kilde: https://pennstatelearning.psu.edu/istudy_tutorials/cooperativelearning/cooperativelearning4.html. Sikkerhed: middel-høj.

## Testmiljø (eget)
`/home/claude/arbejde/review_hold/`:

| Fil | Hvad |
|---|---|
| `harness.js` | Node-mægler, der leverer broadcast på tværs af browserkontekster. Websocket bevarer rækkefølgen pr. afsender→modtager, mens REST kan bytte rækkefølgen. Forsinkelse 30–160 ms. Siden kan sættes offline. Beskeder tælles centralt (1 + modtagere) med spidsmåling i et vindue på 1 sek. RPC'erne afviser ukendte parametre (PGRST202), og `rv_gem_highscore` kræver en session. |
| `mock_sb.js` | supabase-js-API: `channel/on/subscribe/send` (REST før SUBSCRIBED), `removeChannel`, `rpc`, `from().select().order()` og `auth`. `persistSession` virker som i supabase-js. |
| `lib.js` | Elevhandlinger. Klik i brugerfladen (mellemrum → menu → Aflever) eller elevsidens egen kodevej. |
| `s1_helkamp.js` | Hel kamp. |
| `s2_spoegelse.js` | Elev forlader kampen. |
| `s3_last.js` | 30 elever. |
| `s4_trafik.js` | Lækage og tastefejl. |
| `s5_fag.js` | Fagligt tjek. |
| `s7_regression.js` | Jeopardy og v2. |
| `dbg_menu.js` | Fejlen med mellemrum, der hopper (hul 7). |

**Forskelle fra byggerens `test/mock_holdkamp.js`:**
- Byggerens mock kører i browseren via BroadcastChannel og tæller pr. fane. Den måler derfor ikke spidser på tværs af klienter.
- Den har ingen offline pr. side og deler login via en localStorage-flag.
- Hverken byggerens mock eller min simulerer, at Supabase **afbryder ved over 100/s**. Derfor skal hul 3 testes mod den rigtige server.
- Byggerens test bruger testkroge (`?test=1`, rs=40 s). Jeg testede live-filerne og styrede uret med Playwright clock i trin på 8 sek. Det gav ingen falske frakoblinger.

**Rigtig database (tekstvaerkstedet), læst med SQL:**
- `rv_gem_highscore` kører som security definer, kun for `authenticated`. Den kræver `auth.uid()`, validerer felter og intervaller og erstatter samme kamp (`delete … where teacher_id = auth.uid() and kamp = p_kamp`).
- Tabellen har CHECK på de 12 holdnavne, klassetrin, point og låse, UNIQUE(teacher_id, kamp, holdnavn) og RLS.
- `rv_hent_highscore` (anon) giver top 20 og top 10 siden mandag efter dansk tid, sorteret på point faldende og derefter ældst først.
- Konklusion: serversiden er i orden. Kun én ting er ikke tjekket: om der er åben tilmelding i Auth. Er der det, kan enhver med en konto poste point (højst 10.000, kun faste navne).

## MÅL OPFYLDT 11/15

| # | Mål | Status |
|---|---|---|
| 1 | Hel kamp: 12 elever, klik-og-flyt → hold 3/5/4, 3 runder på uret, tavle 45 s → næste runde automatisk, slut, highscore gemt og vist (lærer, elevens slutskærm, forside) | ✓ |
| 2 | Ledetråde kun hos den rette elev: DOM, dekrypteret tilstand og rå trafik for alle 12 elever i 2 runder. Ingen ledetråd eller opgavetekst står i klartekst (s4: 54 af 67 beskeder krypteret, resten er signeret tilstand uden ledetråde) | ✓ |
| 3 | Låsen kræver alle fire ledetråde | **✗ hul 1** |
| 4 | Afledere ("Bo"/lister afvises), 5-forsøgsgrænse (6. forsøg tæller ikke), tal præcist, tastefejl i langt ord godtaget ("girafer") | ✓ (bemærkning: hul 9) |
| 5 | Dovenskab: tom del eller tom egen opgave sendt uden om knappen = 0 point, ingen ledetråd, tæller som forsøg. 2. forsøg giver 0 point. Point stemmer med mit eget regnestykke for hold med n = 3, 4 og 5 (inkl. ×4/n) | ✓ |
| 6 | Falske beskeder: andens id med egen nøgle afvises. Replay afvises (seq). Felterne `point`/`ok` ignoreres. Svar på en del, man ikke ejer, ignoreres | ✓ |
| 7 | Andre holds ledetråde: den private kanal kan aflyttes, men ikke åbnes | ✓ – **men ✗ via vaert.html (hul 4)** |
| 8 | Gen-deltagelse: genindlæsning giver samme id og ingen dublet | ✓ (ny fane = ny spiller, hul 6) |
| 9 | Frakobling midt i runden: frakoblet efter 15 s, makker overtager delen, ingen dublet ved genkomst | ✓ – **men ✗ ved frakoblet/forladt ved rundestart (hul 2)** |
| 10 | Lærerskærm genindlæst midt i runden: samme kamp, kode og ur. Elevsvar bedømmes (160 ms), ledetråd når frem | ✓ |
| 11 | Ingen udskamning: tavler (projektor og elev) og highscore viser kun holdnavne og holdpoint. `rv_gem_highscore` indeholder ingen elevnavne | ✓ (note: hul 11) |
| 12 | Fagligt: alle 48 holddele + 210 bankopgaver bedømt som vist. Facit godkendes i begge systemer, valgfri kommaer er valgfri, et manglende tegn underkendes, blankt underkendes, intet opgavetegn lækker i den viste tekst. 20 læst manuelt (nedenfor) | ✓ |
| 13 | Belastning: 30 elever under 100 beskeder/s | **✗ hul 3** |
| 14 | Regression: v2 (byggerens test_v2 100 ok på kopi + egen indlæsning uden fejl) og Jeopardy (egen røgtest over sikker.js + byggerens test) | ✓ |
| 15 | Highscore: kun lærer, faste navne, samme kamp erstattes, uge/alle tiders | ✓ |

## HULLER

### HUL 1 – Låsen kan åbnes uden samarbejde → ALVOR: blokerer
- **Problem:** Kims krav "samarbejdet er nødvendigt / ingen kommer videre uden at arbejde" holder ikke for 5 af 12 missioner.
  - **Tal-låse (H1-02 = 32, H2-02 = 19, H2-04 = 20):** `kodeOK` godkender et svar på ≤6 ord, hvis koden står som ét af ordene. "15 16 17 18 19 20" åbner både H2-02 og H2-04 i **første** forsøg, uden én løst del og med fulde 60 point. Afprøvet i spillet i 2 kørsler.
  - **Elimineringslåse (H2-01 og H3-03):** 5 muligheder og 5 forsøg. Prøv navnene ét ad gangen, så åbner låsen altid, uden ledetråde (20 point).
- **Reproduktion:**
  - `node -e` med `kodeOK("28 29 30 31 32 33",["32",…],[],{min:5,taltPraecist:true,strengAfleder:true})` → true.
  - `s1_helkamp.js` runde 2, blok "haglskud".
- **ANVISNING:**
  1. `proevKode`: afvis kodeforsøg, til holdet har løst mindst 3 af 4 dele (`x.d.filter(d=>d.loest).length>=3`). Eleven får beskeden "Løs mindst tre dele først". Det tager både haglskud og trold (hul 5).
  2. `kodeOK` med `taltPraecist`: afvis svar, der indeholder mere end ét tal-token.
  3. Elimineringslåse: højst 2 forsøg (`laas.maks` i filen eller `min(5, muligheder−3)`).
  - Ret testlinjerne i `test_holdkamp.js` til.

### HUL 2 – Elev, der er væk ved rundestart, får en del, som aldrig gives videre → ALVOR: blokerer
- **Problem:** `startRunde` fordeler 4 dele på `med` (online først, så offline). Et hold på 3 online + 1 offline giver altså del 4 til den fraværende. `forældreløse()` køres kun, når nogen *går* fra online til offline, eller ved flyt. En elev, der allerede var væk (har trykket "Forlad kampen", gået hjem, til sundhedsplejersken, ny enhed), beholder derfor delen **hele runden**.
  - Holdet kan aldrig få den ledetråd. Ord-låse kan ikke åbnes.
  - `n = h.med.length` tæller den fraværende med, så egne opgaver omregnes ×4/4 i stedet for ×4/3.
  - Lærerens "Venter"-boks er skjult under runden, så eleven kan ikke fjernes.
  - Også "Finn 2" fra en ny fane, der forlader kampen igen, bliver et permanent spøgelse.
- **Reproduktion:** `s2_spoegelse.js`: 4 elever. Dan trykker "Forlad kampen" på tavlen → runde 2: `del4: Dan(off)`, stadig efter 20 s, n = 4.
- **ANVISNING:**
  1. I `startRunde`: fordel kun på online elever (alle, hvis ingen er online). Sæt `n` = antal online. Kald `forældreløse(h)` til sidst.
  2. `bye` (Forlad kampen): fjern eleven fra holdet med det samme (`flyt(id, "")` + `fjernEjer`).
  3. Vis "Venter"-boksen (eller en ✕ på hver chip) under runden, så læreren kan fjerne en elev.

### HUL 3 – Trafikspidser langt over 100 beskeder/s med 30 elever → ALVOR: vigtig (skal måles mod rigtig server før klassebrug)
- **Målt med 30 elever (28 lette klienter med samme protokol + 2 rigtige elevsider):**

| Situation | Beskeder/s |
|---|---|
| Join-storm, alle inden for 2 s | 1259 (spids, 1 s-vindue) |
| Joins spredt over 34 s | 265 (spids) |
| Rundestart | 312–410 (spids) |
| Midt i runden, gennemsnit | 34–43 |
| Midt i runden, spids | 151–160 |
| Rundeslut | ca. 100 |

  - Midt i runden fordeler gennemsnittet sig sådan: ind ca. 16/s, hovedkanal 11–19/s, privat 6–8/s.
  - Værten følger med: svartid median 200 ms, p95 ca. 285 ms, hovedtråd p99 under 3 ms forsinkelse, 0 frakoblede.
  - Hold: 4/4/4/4/4/4/3/3.
- **Årsag:** `udsend(true)` går uden om 2-sek.-grænsen ved *hver* ny elev og *hvert* kodeforsøg, og hver gang er det 1 + 30 beskeder. Ved rundestart kommer der desuden 30 × `sendP` på én gang. README's regnestykke (36/s) tager kun gennemsnittet med, ikke spidserne.
- **Følge:** Ifølge Supabase afbrydes alle forbindelser i projektet ved overskridelse. Klienterne genforbinder, og spillet har gensendelse, men starten af en runde kan hakke. Det gælder også andre spil i samme projekt.
- **ANVISNING:**
  1. `udsend(true)` kun ved faseskift. Nye elever og kodeforsøg bruger den normale `udsend()`, evt. med 1 sek. som grænse.
  2. Spred `sendP` ved rundestart over ca. 1,5 s.
  3. Skriv spidserne ind i README.
  4. Lav `test_rigtig_server.js` til holdkampen med ca. 25 lette klienter mod tekstvaerkstedet, og se, om der kommer `tenant_events`/genforbindelser.

### HUL 4 – vaert.html udleverer alle koder og hele facit → ALVOR: vigtig
- **Problem:** Data er XOR-kodet med en fast nøgle i selve siden, og `DATA` er global. En elev åbner `vaert.html` (linket står på elevforsiden), skriver `DATA.missioner` i konsollen og får titel → kode for alle 12 missioner. Missionstitlen vises på elevens skærm, så koblingen er triviel. Bankens facit ligger samme sted.
- **Reproduktion:** `s1_helkamp.js`, punkt 5 → "Pokalen er væk=reservemålmandens gamle taske; Skab nummer ?=32; …".
- **ANVISNING:** Hent bank og missioner først efter lærerlogin, fx en RPC `rv_hent_holdkamp_data()` kun for authenticated, eller en tabel med RLS for authenticated. Indtil da: fjern linket til lærerskærmen fra elevforsiden. Det hjælper kun lidt, men gør hullet mindre synligt.

### HUL 5 – Én elev kan lukke holdets lås alene → ALVOR: vigtig
- **Problem:** 5 vrøvle-koder på ca. 10 s, så er låsen lukket for hele holdet i runden. Det er en sabotage-/trold-mulighed i et spil om samarbejde.
- **Reproduktion:** `s1_helkamp.js`, punkt 7 → `lukket=true, forsøg=5`.
- **ANVISNING:** Løses for det meste af hul 1, punkt 1 (3 dele løst først). Desuden højst 1 kodeforsøg pr. elev pr. 20 s, så flere fra holdet skal være med.

### HUL 6 – Læreren kan ikke fjerne eller omdøbe en elev; ny fane giver en ekstra spiller → ALVOR: vigtig
- **Problem:** Kaldenavne er fritekst og vises på projektoren uden filter. En elev, der åbner en ny fane eller enhed, kommer med som "Finn 2" på det mindste hold (og bliver til et spøgelse, se hul 2). Læreren har kun "flyt".
- **ANVISNING:** Giv hver chip en ✕-knap: værten fjerner eleven og blokerer id'et i kampen. Brug navnefilteret fra de andre spil, hvis det findes. Ellers vis navne som "Elev 1–30" på projektoren og de rigtige navne kun i lærerens liste.

### HUL 7 – Mellemrum hopper ved mus-hover ved linjeskift → ALVOR: kosmetisk/vigtig (findes også i hovedspillet)
- **Problem:** `.gap.c:hover{min-width:20px}` inde i et `.w{white-space:nowrap}`-ord. Ved hover bliver ord+mellemrum bredere og springer til næste linje, så klikket rammer `.txt`, og menuen åbner ikke. Mus/Chromebook rammes, iPad gør ikke (pointer:coarse).
- **Reproduktion:** `dbg_menu.js` (H3-04 del 2, mellemrum 12 efter "flyve").
- **ANVISNING:** Brug `outline`/`box-shadow` eller `transform:scale` ved hover i stedet for min-width, så layoutet ikke ændres. Ret det også i `spil_skabelon.html`.

### HUL 8 – Ubegrænset prøv-og-fejl på holddele → ALVOR: kosmetisk
- **Problem:** Værten markerer forkert satte tegn og melder antal manglende. Der er ingen ventetid, så en del kan løses ved at sætte ét komma ad gangen. Det er stadig arbejde i teksten, men en genvej uden om reglen.
- **ANVISNING:** 5 s ventetid efter 2. forkerte forsøg på samme del (som kode-ventetiden).

### HUL 9 – Tastefejl i korte ord godtages via hele koden → ALVOR: kosmetisk
- **Problem:** `kodeOK` sammenligner også hele den normaliserede kode med lev ≤ 1. "far stinkende venstre gummistøvle" godtages, selv om "fars" er kort. Det er harmløst med de nuværende koder (ingen ledetråd er 1 tegn), men afviger fra "tastefejl kun i lange ord".
- **ANVISNING:** Dokumentér det, eller lad `opt.min` gælde pr. token også i helkode-sammenligningen.

### HUL 10 – Elevlogin bliver liggende 8 t i localStorage → ALVOR: kosmetisk
- **Problem:** På delte maskiner spiller næste elev som den forrige, og svarene logges til den forriges lærerlog. Det er synligt ("✓ Logget ind som …"), men let at overse.
- **ANVISNING:** Udløb på ca. 1 lektion (90 min), eller spørg "Er du X?" ved join.

### HUL 11 – Navne pr. del i elevens statuslinje → ALVOR: kosmetisk (ingen ændring nødvendig)
- **Problem:** "Del 2 · Cira" uden ✓ viser holdet, hvem der mangler. Det er kun internt i holdet og nødvendigt for samarbejdet. Udadtil (projektor, tavle, highscore) vises kun holdpoint. Projektoren viser elevnavne på chips under runden (ingen point).
- **ANVISNING:** Behold. Overvej kun at vise ✓ uden navne, hvis Kim ønsker det endnu blødere.

## Fagligt – 20 stikprøver, som de vises og bedømmes (sikkerhed: høj, DSN *Komma – basisreglerne*, RO)

**Holddele:**
- **H1-01-D1 (R1):** 4 sætninger, sidste med "?". ✓
- **H1-02-D2 (R2):** ", og under det var der …" (to helsætninger). ✓
- **H1-03-D3 (R1):** spørgsmål i midten. ✓
- **H1-04-D4 (R2):** "grinede(,) da far …" er valgfrit, ", men" er påkrævet. ✓
- **H2-02-D1 (R3):** "Når klokken slår tolv, tændes". ✓
- **H2-03-D2 (R5):** "Sofus og Ida, gå …", opremsning uden komma foran og. ✓
- **H2-04-D3 (R3):** "se(,) hvor mange". ✓
- **H3-01-D4 (R5):** indskud med komma på begge sider + "sagde(,) at". ✓
- **H3-03-D1 (R7):** Odense/Men med stort, torsdag med lille. ✓
- **H3-04-D2 (R4, system):** begge systemer godkendes, ", fortæller" er påkrævet. ✓

**Bank:**
- **R1-1-01, R1-3-02:** entydige sætningsgrænser. ✓
- **R2-2-03:** "nøgle, eller ved træneren". ✓
- **R3-1-04:** ✓
- **R3-3-05:** "Hunden(,) der …, har", slutkomma påkrævet. ✓
- **R4-2-06:** ✓
- **R5-1-07:** ✓
- **R5-3-08:** ✓
- **R7-2-09:** Middelfart/Tyskland/Bo. ✓
- **R8-1-10:** nyt afsnit ved ny dag. ✓

Maskintjek af alle 258: 0 fejl.

## GODKENDT
- **Arkitektur:** Værten er autoritativ og bedømmer elevens tegn, og eleven får aldrig facit. Kryptering og signering (sikker.js `lukTil`/`aabnFra`) holder mod aflytning, forfalskning og replay.
- **Pointregnskab:** stemmer for hold med 3, 4 og 5 elever, og tomme afleveringer giver ingen point.
- **Robusthed:** genforbindelse, elev- og værtsgenindlæsning og uret på tværs af runder virker.
- **Highscore:** klient og server er korrekte og indeholder ingen elevnavne.
- **Fagligt indhold:** korrekt.
- **Regressioner:** ingen i v2 eller Jeopardy. Jeopardys ene testfejl ("deltager: lobby-besked") kommer også med den oprindelige sikker.js. Det er en ventebetingelse i testen: min egen test får beskeden efter kort ventetid.

**Klar til Kims klasse:** efter hul 1 og 2 er rettet, og hul 3 er målt mod den rigtige server, eller holdkampen er prøvet med højst ca. 15 elever. Hul 4–6 bør rettes før brug i flere klasser.
