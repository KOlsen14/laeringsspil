# REVIEW v2 – Tekstværkstedet open world (Havnstrup) · 16.12.2026

Uafhængig reviewer. Byggerens tests og rapport er ikke brugt som bevis. Alt herunder er testet med egne Playwright-scripts mod `redaktionen/v2/index.html` (headless Chromium, supabase-CDN blokeret eller erstattet af min egen mock). Der er ikke ændret noget i repoet.

- Scripts: `/home/claude/arbejde/review_v2/` (`t1_dygtig.js` … `t8_speed.js`, `lib.js`, `play.js`, `solve.js`, `flow.js`, `mock_sb.js`)
- Dekodet facit (som en snyder ville gøre det: XOR-nøglen står i siden): `/home/claude/arbejde/review_v2/data.json`
- Skærmbilleder: `/home/claude/arbejde/review_v2/shots/`

## Svar til lead

**Klar til at Kim selv spiller den: JA.** Alle 5 kvarterer kan spilles fra start til finale uden nedbrud og uden konsolfejl, og spærringerne holder.
**Klar til elever: NEJ.** Hul 1–7 skal rettes først. Hul 1 får spillet til at dømme et korrekt svar forkert allerede i den første opgavetype.

## Ekspertorientering (kilder og sikkerhed)

| Kilde | Hvad den siger | Brugt til | Sikkerhed |
|---|---|---|---|
| [Makri m.fl. 2021, *Digital Escape Rooms … Systematic Literature Review*, Sustainability 13(8)](https://www.mdpi.com/2071-1050/13/8/4587) | Gåder skal være "neither too easy nor too difficult". Hints skal komme præcist, når eleven har brug for dem. Debriefing er afgørende. Evidensen er tynd (kun 7 studier med før/efter-test). | Gåde- og hintdesign, behovet for lærerens opsamling | middel |
| [UCL, *A Critical Examination of Feedback in Early Reading Games*](https://discovery.ucl.ac.uk/10041423/1/A%20Critical%20Examination%20of%20Feedback%20in%20Early%20Reading%20Games%20camera%20ready.pdf) | Mange læringsspil fremmer prøv-og-fejl. "Feedback is most effective when it is elaborated." Nessy viser det rigtige svar og giver derefter *nyt* indhold. | Den dovne rute (hul 3) | middel (undersøgelsen handler om yngre børn) |
| [lex.dk: udråbstegn](https://lex.dk/udråbstegn) | Udråbstegn markerer bl.a. "ordrer som *Se lige ud!*" | Hul 1 | høj |
| VIDEN.md §2 og §3.3 (projektets egen fil, som henviser til DSN's *Komma – basisreglerne* 2025). DSN-siden er ikke hentet igen i denne session. | Udråbstegn efter befaling med eftertryk. Foran en uddybende ledsætning er komma obligatorisk. | Hul 1 og hul 7 | høj for reglerne; middel for min vurdering af hver enkelt sætning |
| WCAG 2.2, kriterium 2.5.8 (mål på mindst 24×24 px). Kendt standard, ikke slået op i denne session. | Minimumsstørrelse på trykflader | Hul 13 | høj |

## MÅL OPFYLDT

**Kims ord: 5 af 6 fuldt opfyldt, 1 delvist. Tidligere krav: 1 af 5 fuldt, 3 delvist, 1 ikke opfyldt.**

| Mål | Status | Begrundelse |
|---|---|---|
| Open world | ✅ | Eleven går frit rundt i byen med piletaster, WASD, klik og tryk. Der er 5 kvarterer bag porte. |
| Læse små gåder, der viser vej | ◐ | Alle gåder peger entydigt på ét sted, når man kender stedernes navne. Men navnet står først, når man står ved tingen, og der er kun ét lokkested pr. kvarter. Se hul 8. |
| Ledetråde | ✅ | Notesbogen fyldes, og ledetrådene og afsløringerne bruges ved låsene. |
| Kontekstbaseret grammatik i små opgaver | ✅ | 6 små opgaver pr. kvarter, 4 af dem spor fra historien med læsespørgsmål. Med faglige huller (1, 6, 7). |
| Leder frem til en større tekst, der skal rettes | ✅ | 5 store tekster med 1–4 runder hver. Regel 1, systemvalget i R4 og replikvalget virker. |
| Interaktivt: små opgaver bygger op til noget større | ✅ | Sted, ledetråd, gåde, stor tekst, Din tur, lås og port. Undtagelse: finalens aha-oplevelse er ødelagt (hul 4). |
| Man kommer ikke videre uden at arbejde | ◐ | Alle spærringer holder. Men en doven elev kan klikke sig gennem de store tekster uden at tænke (hul 3), og Din tur godtager en tekst om noget helt andet (hul 10). |
| Intet korrekt svar dømmes forkert | ❌ | "!" efter en bydeform dømmes forkert (hul 1). Et ekstra afsnit i K5 kan forsvares, men dømmes forkert (hul 11). |
| Fagligt korrekt (DSN) | ◐ | De store tekster er korrekte. 2 af 10 tilfældige små opgaver har fejl (hul 1 og 7). Navne-lækage i R1 (hul 6). |
| Motiverende og ikke tungt for 13-årige | ◐ | Byen er indbydende, historien hænger sammen, og Din tur er kort. Men K2 runde 2 er en gentagelse (hul 2), instruktionen kan ikke læses i K3 og K5 (hul 5), og K5 har 4 runder med ca. 120 ord hver. |

## HUL-KORT

### HUL 1 → ALVOR: blokerer (for elever) · "!" efter en bydeform dømmes forkert
- **Reproduktion:** K1, Materialerummet (bankopgave R1-1-07, set i `shots/m6_menu.png`): *"… Tag varmt tøj på …"* → sæt "!" → Aflever → "Her skal der stå et andet tegn." I motoren giver `grade()` resultatet "forkert" og ok=false.
- **Omfang:** Der er 11 bydeformer med punktum i R1-banken (R1-1-01, -02, -04, -05, -06, -07, -10, R1-2-02 ×2, R1-2-03, R1-2-09) og desuden R1-3-07 "Stil jer på en lang række". Ingen R1-opgave, intet spor og ingen stor tekst kræver "!" nogen steder.
- **ANVISNING:** Den enkleste løsning er at fjerne "!" fra R1-menuen (`MENU.R1`) og ændre instruktionen til "sæt punktum eller ?". Alternativt kan "!" godkendes, overalt hvor facit er "." (mildt, ligesom regel 1). Lav en unit-test: intet "!" må give "forkert", hvis facit er ".".

### HUL 2 → ALVOR: vigtig · K2 runde 2 (R4) gentager hele runde 1, men spillet siger, at tegnene "står rettet"
- **Reproduktion:** Løs Trykkeriet runde 1 (R3). Modalen siger: "Tegnene fra runde 1 står nu rettet." I runde 2 er alle R3-kommaer fjernet igen ("Da klokken slog tolv i nat startede …", `shots/K2_stor_r2.png`). Runde 2 kræver 6 R3-kommaer igen plus 3 valgfrie startkommaer.
- **Årsag:** `rundeTekst` skelner på kategori. Både R3 og R4 hører til kategori "C", og `parse` fjerner alle kommaer i R2–R5.
- **ANVISNING:** Lav K2 om til én samlet runde, `runder:["R3"]` + `runde_regler:{"R3":["R3","R4"]}`, med strengt systemvalg (som K5's runde 2). Det gør også K2 lettere. Alternativt: lad kun `(,)` være mellemrum i R4-runden og vis de faste kommaer som tekst.

### HUL 3 → ALVOR: vigtig · En doven elev kan klikke sig gennem de store tekster uden at læse dem
- **Reproduktion (`t4_lazy.js`):** K1 Tavlen runde 1. Sæt "." i de første 8 mellemrum (minimumskravet) og tryk Aflever. **Alle 20 problemsteder markeres, også de 13 steder, hvor der mangler et tegn.** Facit-positionerne er dermed afsløret. Tryk "Tjek igen" uden at ændre noget. Herefter viser menuen det rigtige tegn på hvert markeret sted. Teksten er rettet efter 59 klik. En dygtig elev bruger ca. 27 klik. Den dovne elev mister kun mønterne for første forsøg.
- **ANVISNING:** I ret til-fasen skal kun de steder markeres, hvor eleven selv har sat et tegn, der er forkert eller i overskud. Manglende tegn meldes som et antal pr. linje eller sætning ("Der mangler 2 tegn i 3. linje"). Det rigtige tegn må kun vises på steder, eleven selv har prøvet to gange. Overvej også, at Aflever kræver, at mindst halvdelen af de satte tegn er rigtige, før der kommer markeringer. Det samme gælder R7 og R8.

### HUL 4 → ALVOR: vigtig · Finalens svar røbes, før eleven når låsen
- **Reproduktion:** K5. Spor S5-3 skriver "… Hun hedder Ellen Vinter", og S5-4 spørger "Mormor, er du Skyggen?". Efter den store tekst giver **Ellen Vinter** Din tur: "Ellen Vinter spørger, om du vil være byens nye tekstretter". Den lilla person står desuden med navneskiltet "Ellen Vinter" i studiet fra første skridt. Først derefter spørger låsen: "Hvem er Skyggen?" Svaret er givet på forhånd.
- **ANVISNING:** Giv Din tur-personen et neutralt navn indtil låsen ("En ældre dame") eller flyt Din tur til efter låsen. Fjern "Hun hedder Ellen Vinter" fra S5-3, og lad navnet blive udledt af spor: fx en nøgleliste i S2-4 med "E. Vinter, korrektur" sammen med "E og V" under manuset. Så kombinerer eleven selv.

### HUL 5 → ALVOR: vigtig · Instruktionslinjen kan ikke læses i K3 og K5
- **Reproduktion:** `shots/K3_stor_r1.png` og `shots/K5_stor_r1.png`: mørkeblå tekst på mørkelilla eller mørk stribet baggrund. Linjen er den eneste instruktion, der står på skærmen.
- **ANVISNING:** Lys tekst eller en hvid "pille" bag `#task` i temaerne `w2` og `w4`. Tjek mindst 4,5:1 i kontrast.

### HUL 6 → ALVOR: vigtig · Navne-lækage i R1: nogle sætningsbegyndelser står med stort
- **Reproduktion:** I K1 runde 1 står der "… stranden **Ingen** kunne …", "… væk **Jeg** ringede …" og "… halvleg **Hvem** vendte …". I K5 runde 1 står "**Jeg** er ked af", "**Ingen** på redaktionen" og "**Nu** træder jeg". Det store bogstav afslører sætningsgrænsen og gør visningen inkonsekvent.
- **Årsag:** `names()` samler alle ord med stort, der ikke står efter et sluttegn. Navnesættet indeholder derfor bl.a. Jeg, Hvem, Ingen, Nu, Kom, Der, Bliv, Gå, Ser, Vil, Kære, Huset, Røde og Redaktøren. Lækagen ses i 13 R1-banktekster, S1-1, S1-2, ST-K1 og ST-K5.
- **ANVISNING:** Brug en eksplicit navneliste (personer, steder, byer) i `verden.json`, eller udeluk ord, der også står med lille et andet sted i banken, og læg en stopordsliste oven i (pronomener, spørgeord og verber). Lav en unit-test: intet ikke-navn i NAMES.

### HUL 7 → ALVOR: vigtig (fagligt) · Uddybende ledsætninger er markeret som valgfrit startkomma
- **Reproduktion:** R3-3-06 *"Forestillingen(,) som handler om en tidsrejse, blev …"* har forklaringen "Kommaet foran er valgfrit". Forestillingen er allerede kendt, så ledsætningen er uddybende, og kommaet foran er obligatorisk (VIDEN §3.3). Det samme gælder R3-3-03 (Arrangøren …), R3-3-10 (Ræven, som tydeligvis var sulten …), R3-3-09 (Butikken … efter "den nye butik"), R4-3-03 (Den nye cykelsti …) og R4-3-10 (Huset …). R3-3-07 og R4-3-07 kan læses begge veje. Eleven dømmes ikke forkert, men lærer en forkert regel, og i R4 bekræftes systemet "uden startkomma" på steder, hvor kommaet er påkrævet.
- **ANVISNING:** Lad censor gennemgå alle `X(,) som/der/hvor` efter et bestemt navneord. Skriv dem enten om til entydigt afgrænsende sætninger (*"Den bus(,) der kører klokken otte, er altid fuld"*), eller marker kommaet foran som påkrævet og ret forklaringen.

### HUL 8 → ALVOR: vigtig · Gåderne kan ikke løses på kortet, og det er billigt at gætte sig frem
- **Reproduktion:** Stederne har ingen navne på kortet (`shots/K1_by_foer_stor.png`). Ikonerne er generiske: Kiosken og Materialerummet er begge en "seddel". Navnet vises først, når eleven står ved tingen ("Undersøg: Materialerummet"). Hvert kvarter har kun 1 lokkested, så den sidste gåde i hvert kvarter er et 50/50-gæt, og et forkert besøg koster ingenting.
- **ANVISNING:** Vis skilte med stedernes navne på kortet, eller brug ikoner, der matcher stedet (kasse ved kiosken, mål, bænk, skab). Så går eleven fra at læse gåden til at finde stedet på kortet. Tilføj 2–3 lokkesteder med nærliggende navne pr. kvarter, og overvej, at et forkert besøg koster 1 mønt.

### HUL 9 → ALVOR: vigtig (lærerdata) · Sporopgaverne logges ikke
- **Reproduktion (mock, `t5_regr.js`):** Gennem hele K1 sendes kun 4 `record_answer`: 2 bankopgaver og ST-K1-R1/R2. De 4 sporopgaver med tegnsætning sendes ikke (`firstResult`: `if (s.isSpor) return`). I v2 udgør sporene 4 af 6 små opgaver pr. kvarter (20 i alt), som hverken læreren eller det adaptive niveau ser. Det samme gjaldt i v1, men vægten er større nu.
- **ANVISNING:** Log sporene med `qid = S1-1` osv. og `bane = spor.bane`.

### HUL 10 → ALVOR: kosmetisk–vigtig · Din tur godtager en tekst om noget andet
- **Reproduktion:** K1 Din tur: "Min hund hedder Fido, og den er meget sød. Jeg kan godt lide pizza med ost." Tekstretteren har ingen spørgsmål, og teksten kan gemmes. Volapyk, afskrift af rammen og for få sætninger bliver korrekt afvist.
- **ANVISNING:** Før "Gem" skal eleven sætte flueben i en tjekliste ud fra rammen ("Jeg har skrevet om træningen", "Jeg har brugt og/men/for/så mellem to hele sætninger"). Den bliver ved med at spørge og dømmer ikke.

### HUL 11 → ALVOR: kosmetisk · Et forsvarligt afsnit dømmes forkert i K5
- Et nyt afsnit før "Jeg er ked af besværet." (skift fra følger til undskyldning) giver "afsnit-ekstra". **ANVISNING:** Marker stedet `(¶)`.

### HUL 12 → kosmetisk · To personer med samme navn i samme kvarter
- Der står to "Træner Hansen" i K1 (ankomst og Din tur) og to "Forfatteren Holm" i K3. "Tal med Træner Hansen" bliver derfor tvetydigt. **ANVISNING:** Brug én person, eller giv Din tur-personen et andet navn (fx "Assistenttræner Bo").

### HUL 13 → kosmetisk (vigtig på telefon) · Mellemrummene er små på mobil
- Mellemrummene er 16×22,5 px ved 390 px bredde (mindre end WCAG's 24×24). Menuen i bunden er god. **ANVISNING:** Gør trykfladen mindst 24 px bred med usynlig padding, så den visuelle bredde kan forblive smal.

### HUL 14 → kosmetisk · Lokkestedet Opslagssøjlen passer også på K4-gåden
- K4-6-gåden ("der, hvor koncerter og film bliver reklameret med store plakater") passer også på lokkestedet Opslagssøjlen. Gåden om storskærmen overlapper også delvist med plakatvæggen. **ANVISNING:** Giv lokkestedet et andet navn (fx "Cykelstativet").

### HUL 15 → kosmetisk · Fokus ved opgavestart
- Når en opgave åbnes, ligger fokus i toppen. Det kræver 11 tryk på Tab at nå første mellemrum. **ANVISNING:** Flyt fokus til teksten eller det første mellemrum.

### HUL 16 → kosmetisk · Øvrigt
- Gæst 7. og gæst 8. klasse deler nøglen `rv-gaest`, så næste gæst på en fælles pc fortsætter med den forriges fremskridt.
- "Undersøg"-knappen ligger oven på den nederste del af kortet, så et tryk dér for at gå undersøger i stedet.
- Facit kan dekodes på 1 minut (XOR-nøglen står i siden), og fremskridtet kan ændres via localStorage (testet: alle porte åbne). Det er acceptabelt for målgruppen, men læreren bør vide det.
- "Hilsen Malte Storm." står med punktum efter underskriften.
- "korrekturlæserinde" afvises ved K2-låsen.

## Faglig gennemgang

### De 5 store tekster, runde for runde (mod VIDEN/DSN)
| Kvarter | Runde | Vurdering |
|---|---|---|
| K1 Referat | R1 | Korrekt. "?" efter det direkte spørgsmål. Regel 1 virker: punktum foran men/og/for/så godkendes, og runde 2 viser derefter "Strandby. Men …". Bemærk, at regel 1 også godkender "… på stranden. For alle tegn var væk." Det er en bevidst mild lead-beslutning, som læreren bør kende. Navne-lækage (hul 6). |
| K1 | R2 | Korrekt: 7 kommaer foran og/men/for/så mellem helsætninger. |
| K2 Forsiden | R3 | Korrekt: 6 slutkommaer efter da/selvom/når/hvis/mens. Startkomma foran *at* godkendes både med og uden. |
| K2 | R4 | Systemlogikken er korrekt (blandet giver "sys-mangler"/"system"). Runden gentager R3 (hul 2). |
| K3 Novelle | R5 + RV1/RV2 | Korrekt: opremsninger, tiltale ("Kære gæst, luk …"), svarord ("Nej, det …") og apposition på begge sider. Replikvalgene følger VIDEN §4: kommaet inden for, og den forkerte mulighed er aldrig "kommaet uden for". Aflever er låst, til begge replikker er valgt. Et forkert valg giver en forklaring. |
| K4 Opslag | R7 | Korrekt: sætningsstart, Havnstrup, Liv, Ida, Asta og Malte Storm med stort; "fredag" med lille. |
| K4 | R8 | Korrekt: 2 påkrævede afsnit og et valgfrit før hilsenen. |
| K5 Manus | R1 | Korrekt. Navne-lækage (Jeg ×3, Ingen, Nu). |
| K5 | R2 (R2+R3) | Korrekt. Startkomma ("mærket(,) hvad", "dig(,) end du tror") godkendes, også blandet (mildere end R4, men forklaringen siger "valgfrit"). |
| K5 | R7 | Korrekt (Holms, Havnstrups, "jeg" med lille). |
| K5 | R8 | Korrekt facit. Ét forsvarligt ekstra afsnit dømmes forkert (hul 11). |

### 10 tilfældige små opgaver (seed 1612)
R3-2-08 ✅ · R8-3-08 ✅ · **R3-3-06 ❌ (hul 7)** · R10-1-05 ✅ · R8-1-10 ✅ · **R1-2-02 ❌ ("!" efter "Skriv …"/"Husk …", hul 1)** · R1-3-07 ◐ ("Stil jer …", samme problem) · R7-1-06 ✅ · R9-3-03 ✅ (facit entydigt blandt de tre muligheder) · R3-2-03 ✅.

## GODKENDT (selv testet)
- **Dygtig elev K1 og K2** med tastatur og klik (`t1_dygtig.js`): ankomst, 6 steder, stor tekst, Din tur og lås. Porten åbner, og eleven kan gå ind i næste kvarter. Rent mekanisk tager det 46–49 s pr. kvarter (100–200 felter gang med 5 felter/s).
- **Realistisk tid** (skøn, sikkerhed lav, ikke testet med elever): K1 ca. 15–25 min, K5 ca. 25–35 min (4 runder plus ca. 340 ord i de små opgaver).
- **K3–K5** (`t3_store.js`, med forudfyldt fremskridt): alle runder, replikvalg, Din tur, låse og finale.
- **Gåderne** K1–K5 peger alle entydigt på ét navngivet sted (undtagen hul 14). Hint i notesbogen og i gåde-boksen efter 2 forkerte besøg.
- **Spærringer** (`t2_doven.js`):
  - Lås, stor tekst og Din tur kan ikke åbnes før tid.
  - Spilleren kommer ikke gennem en lukket port med piletasterne (stopper ved x=22,67, porten står på x=23).
  - Et klik bag porten afvises ("porten er låst").
  - Spilleren kommer ikke ud i vandet.
  - `?test=1`, `?dintur=fra` og `#K5` virker ikke, og der er ingen testkrog i siden.
- **Låsen:** tolerant for tastefejl og synonymer (Avisn, trykkeri, kl. 12, mormor, Ellen). Lokkesvarene afvises (praktikant, pedel, fredag, klokken fem). Hint efter 2 forsøg, mønster "A _ _ _ _ _" efter 4.
- **Tekstretteren i Din tur** spørger og dømmer ikke ("Begynder der en ny sætning her?", "Det er rigtigt"). Volapyk, afskrift og for få sætninger afvises.
- **Login (egen mock):** forkert pin giver "Forkert kode". `record_answer` får qid/bane korrekt (R1-2-07/R1, ST-K1-R1/R1, ST-K1-R2/R2). `rv_gem_tekst` får de rigtige parametre. `rv_gem_fremskridt` sender 1.886 tegn.
- **Fremskridt:** bevares ved genindlæsning ("Du har alle ledetråde …"). På en anden computer med tom localStorage hentes det fra serveren, og porten er åben, så eleven kan gå hen til Praktikanten Ida.
- **Øvrigt:**
  - Ingen konsolfejl i nogen kørsel (kun de blokerede skrifttyper).
  - Lærersiden indlæses uden fejl.
  - Mobil 390 px: ingen vandret rulning i byen eller i en opgave. Tryk får spilleren til at gå, og tegnmenuen ligger i bunden.
- **Motivation** (ud fra skærmbillederne): byen er venlig og tydelig, "?" og "!" er klare, gåde-boksen siger altid, hvad man skal, og historien hænger sammen på tværs af kvartererne. Tungt: de store tekster har ca. 100–120 mellemrum pr. runde (lang scroll på mobil), K2 runde 2 er en gentagelse, og K5 har 4 runder.

## De 5 vigtigste huller
1. **Hul 1:** "!" efter en bydeform dømmes forkert (11 R1-opgaver, også den første opgave i K1).
2. **Hul 3:** den dovne rute. Første aflevering afslører alle facit-positioner, og eleven kan klikke sig igennem uden at læse.
3. **Hul 2:** K2 runde 2 gentager runde 1, selvom spillet siger "står rettet".
4. **Hul 4:** finalen røbes (Ellen Vinter nævnes i spor og Din tur før låsen).
5. **Hul 5 og hul 6:** instruktionen kan ikke læses i K3 og K5, og navne-lækagen ("Jeg", "Ingen", "Hvem" med stort) afslører sætningsgrænser i R1. Hul 7 (uddybende ledsætninger) er næste fagligt.
