# Review 2 – Tekstværkstedet beta (15.12.2026)

Uafhængig reviewer (senior spiludvikler af læringsspil + FP9-censor i retskrivning). Jeg har hverken bygget spillet eller lavet første review og har ikke brugt byggerens tests eller testbuild.
- **Hvad jeg har testet:** kun elevversionen `redaktionen/index.html`, med egne headless Playwright-scripts (`chromium.launch()`, al trafik uden for `file:` blokeret).
- **Facit:** fundet som en snyder ville: data er dekodet fra sidens kildetekst (`data.json`), og den viste tekst er matchet mod `window.MOTOR.parse`.
- **Scripts og skærmbilleder:** `/tmp/claude-0/s/997892671580/scratchpad/review2/`.
- **Repoet:** ingen ændringer, ud over denne fil.

## Ekspertorientering (kilde · sikkerhed)
- **Feedback i spil skal forklare og være til at handle på.** Rigtigt/forkert alene virker svagere. Kilde: Wouters & van Oostendorp 2013, *Computers & Education*, metaanalyse. Sikkerhed: høj. → Ret til-flowet er det rigtige greb.
- **Feedback virker kun, når den er korrekt og peger frem.** Forkert feedback kan skade. Kilde: Hattie & Timperley 2007, "The Power of Feedback" (egen viden, ikke slået op nu). Sikkerhed: høj. → En "sikker" markering, der er forkert, er det værste tilfælde (HUL 13).
- **Elever reagerer forskelligt på automatisk skrivefeedback, alt efter om den er rigtig eller forkert.** I en AWE-undersøgelse handlede eleverne på næsten al feedback om rigtige mangler, men på under ¼ af de falske signaler. Kilde: Dey, Gnesdilow, Passonneau & Puntambekar 2024, AIED, "Potential Pitfalls of False Positives". Sikkerhed: middel – deres "false positive" er defineret lidt anderledes end her. → Tekstretteren skal hellere tie end tage fejl.
- **Undervisnings-escape rooms virker kun, når gåden kræver det faglige og ikke kan gættes uden om.** Kilde: Veldkamp m.fl. 2020, review. Sikkerhed: middel. → Lås 1 og 3 (HUL 6).

## Sådan har jeg testet
| Script | Hvad |
|---|---|
| `t_flow.js 8 10` | Dygtig 8.-klasse-gæst spiller **alle 10 baner** med alle 5 låse og egne Din tur-tekster. R4 skifter mellem med og uden startkomma. |
| `t_flow.js 7 4 fejl` | 7.-klasse-gæst, kapitel 1–2, med bevidst fejl i hver 4. tekst → ret til. |
| `t_lazy.js` | Doven elev: aflever uden arbejde på alle 10 baner, tilfældige klik, Din tur-snyd, URL-tricks, gæt på lås. |
| `t_retter.js` | 15 nye korrekte + 11 forkerte elevsætninger, kørt gennem elevsidens `MOTOR.tekstretter`, og 55 kodegæt på de 5 låse. |
| `t_misc.js` | Hele banken, trykfejl ×600, R3 blandet startkomma, CSS-mål, mobil 390 px, finale, lærerside uden CDN. |

**Stabilitet:** 0 `pageerror` i alle kørsler. De eneste konsolfejl er de net-kald, jeg selv blokerede (fonts og Supabase).

---

## MÅL OPFYLDT: Delvist (tæt på)

| Kims kernekrav | Vurdering |
|---|---|
| Man må ikke kunne komme videre uden at arbejde | **Ja i banerne:** alle 10 banetyper er låst, og tilfældige klik giver 0/10 rigtige. **Delvist i Din tur:** copy-paste af opgaveteksten godkendes (HUL 2). |
| Tekstretteren må spørge, ikke dømme forkert | **Nej:** 9 af 15 nye korrekte sætninger bliver markeret. 4 af dem er "sikre" markeringer, som eleven ikke kan afvise, så korrekt tekst skal gøres forkert, før man kan gemme (HUL 13). |
| Fagligt korrekt | **Ja.** De omskrevne R4-tekster er korrekte (30/30 gennemlæst), trykfejl-jagten er rettet, og R3 er rettet. Kun én forklaring har en sprogfejl (HUL 15). |
| Motiverende for 13-årige | **Ja, med forbehold.** Mysteriet hænger sammen, kodefelterne giver ægte escape room-følelse, og møntøkonomien holder. Men lås 1 står på kortet, og lås 3 er for let (HUL 6). |

**Status for de 12 huller fra review 1:** 8 lukket, 4 delvist (2, 3, 6, 9), 0 åbne. Derudover 4 nye huller (13–16), heraf ét, der blokerer.

---

## De 12 huller fra review 1

**HUL 1 – R4 uden arbejde → LUKKET**
- **Reproduktion:**
  - Tom aflevering: Aflever er låst på alle 7 klik/stort/afsnit-baner.
  - R4 viser "Vælg først dit system". Uden komma er låsen "mindst 1 tegn" ("Uden") eller "mindst 2 tegn" ("Med").
  - Alle 224 klik/stort/afsnit-opgaver inkl. spor har ≥1 påkrævet tegn.
  - Ingen R4-opgave kan afleveres tom eller uden systemvalg.
  - Tilfældige klik i R1/R2/R4: 0 af 30 tekster rigtige i første forsøg.
- **Observation, ikke et hul:** En elev kan altid vælge "Uden startkomma" og dermed aldrig øve startkomma. Det er korrekt efter DSN, men læreren bør vide det.

**HUL 2 – Din tur kan klares uden arbejde → DELVIST**
- **Lukket:**
  - Volapyk afvises (`bla bla …`, `Asdf qwer …`, `Hej hej ×4`), og det samme gør én lang sætning uden tegn.
  - Sikre markeringer har ingen "Det er rigtigt"-knap.
  - Mønter er 5 + 5.
- **Stadig åbent (reproduceret i `t_lazy.js`):** Disse tekster godkendes uden markeringer, og Gem er klar (+5 mønter):
  - **Selve opgaveteksten** kopieret ind ("Klubben har fået en ny boldmaskine. Skriv 2 sætninger til opslagstavlen …").
  - Hvorfor-kortets eksempel ("Vi kom for sent. Bussen var kørt.").
  - En banktekst.
  - En tekst om noget helt andet ("Min kat hedder Bob …").
  - Etordssætninger ("Boldmaskine. Bold. Maskine. Ny. Klub. God.").
- **Andre veje uden om:**
  - `?dintur=fra` står på lærersiden og kan bruges af alle elever til at springe al skrivning over (bekræftet: banen går direkte til slutskærmen).
  - Møntfarm: skriv bevidst lille begyndelsesbogstav, tjek, ret → +10 i stedet for +5 (bekræftet: 67 → 77).
- → **ALVOR: vigtig** (Din tur påvirker ikke stjernerne, men skrivedelen kan omgås)
- → **ANVISNING:**
  1. Afvis, hvis ≥50 % af elevens ordtrigrammer findes i opgaveteksten, hvorfor-kortet eller banken: "Skriv med dine egne ord."
  2. Kræv mindst 3 ord pr. sætning i gennemsnit.
  3. Gør `dintur` til en lærerindstilling pr. klasse i databasen (eller en kode, ikke et frit ord). Vis ikke linket på lærersiden.
  4. Kosmetisk: giv +5 for "rettet" kun ved regelmarkeringer, ikke ved sikre markeringer.

**HUL 3 – Tekstretteren markerer korrekte sætninger → DELVIST**
- **Lukket:** Alle 7 sætninger fra review 1 er nu umarkerede, og spørgsmålene er neutrale ("… Hvilket tegn passer så – eller ingen?").
- **Åbent:** Mine 15 nye korrekte sætninger giver 9 falske markeringer. 10 af 11 forkerte sætninger fanges (den missede er en opremsning uden komma, som bevidst ikke tjekkes). Detaljer og anvisning i HUL 13 (sikre) og HUL 14 (spørgsmål).

**HUL 4 – Trykfejl-jagt med kommasplejsning → LUKKET**
- 600 genererede quests (R1/R6/R8): 0 med komma i fejlen.
- Eksempler: *Træneren spurgte efter dig i dag vi øvede hjørnespark hele timen.* / *Kommer du til håndbold i dag.*
- R2/R3-kilden giver korrekte fejl (*Når klubben åbner er der gratis boller.*).

**HUL 5 – R3 straffer blandet startkomma → LUKKET**
- R3-3-01/03/05/08/09 med kun det ene valgfrie komma sat bedømmes som rigtige.

**HUL 6 – Låse kan gættes → DELVIST**
- **Lukket:**
  - Kodefeltet virker. 8 forkerte gæt åbner ikke.
  - Hint kommer efter 2 forkerte, mønsteret "A _ _ _ _ _" efter 4.
  - Verden 2 forbliver låst.
  - Låsen viser hele spor-teksterne + svaret og har "Tilbage til kortet".
  - Lås 2 (korrekturlæser) og lås 4 (tolv – kræver S4-2 + S4-4, med *fem* og *elleve* som gode afledere) er rigtig gode.
- **Åbent:**
  - **(a) Lås 1 står på kortet.** Koden er *Avisen*, og verden 2 hedder "2. Avisen" på kortet lige bag låsen (`laas_gaet.png`). Lås 1 kan altså løses uden spor.
  - **(b) Naturlige, rigtige svar afvises** (testet med elevsidens `kodeOK`):
    - *avis* (tastefejl-tolerancen dækker kun 1 tegn)
    - *fredag klokken tolv* og *fredag kl. 12* – lige præcis det, sporet siger
    - *kl. 12.00* og *klokken 12.00*
    - *Vinter* (hendes efternavn)
    - Det er reelt "dømme forkert", og en 13-årig mister troen på gåden.
  - **(c) Lås 3 (Bent) er for let og fører ikke historien videre.** Kapitlet nævner kun to navne (Holm og Bent), og spørgsmålet er en negation ("Hvem kan IKKE være …"). Svaret findes på ≤2 gæt, og koden giver ingen ny viden.
  - **(d) Kun-ét-svar** er overholdt på alle 5 låse. Ingen forkert kode ligger inden for 1 tastefejl af en rigtig. Tolerancen godtager *Kent/Bente/Ben* for Bent, men det er harmløst.
- → **ALVOR: vigtig** (kernen i escape room-følelsen)
- → **ANVISNING:**
  1. Vis låste verdener på kortet som ikon + "???". Navn og kapiteltitel kommer først frem, når forrige lås er åben.
  2. `kodeOK`: godkend også, når en kode står som et helt ord **inde i** svaret (`(" "+v+" ").includes(" "+kode+" ")` på tokens efter `norm` med mellemrum bevaret). Udvid koderne:
     - lås 1: *avis, avisens trykkeri, trykkeri*
     - lås 4: *12.00* i alle former
     - lås 5: *vinter*
     - lås 3: *redaktøren, holms redaktør*
  3. Lås 3: spørg i stedet "Hvilket dyr tegner Skyggen altid?" → *UGLE*. Det er nøglen til Natugle i kapitel 4, så låsen fører historien videre. Behold i så fald S3-2 som spor, og ret DESIGN-teksten til.

**HUL 7 – Møntøkonomi → LUKKET** (første del)
- Fejlfri 8.-klasse har 840 mønter efter 10 baner, præcis butikkens samlede pris (840). 7.-klasse med fejl har ca. 40 pr. bane.
- Ting, der låses op med kapitlerne, er ikke bygget (byggeren siger det selv) → kosmetisk.

**HUL 8 – Usynlige mellemrum og grå stjerner → LUKKET**
- Mellemrum: 22×34 stiplet på PC og 30×40 på touch (målt).
- Stjerner: guld `rgb(242,194,48)`, tomme i muted.
- Kortet viser "Bane N".
- **Ny kosmetisk sidevirkning:** Toasten på 70 px dækker nu overskriften "Godt arbejde!" på slutskærmen (`flow_end1.png`). Se HUL 16.

**HUL 9 – Database og lærerside → DELVIST**
- Lærersiden uden CDN: 0 `pageerror` og en venlig besked ("Ingen forbindelse til serveren").
- Migrationen (`answers.spil`, `rv_gem_tekst`, `rv_tekster`) mangler stadig ifølge byggeren, og jeg har ikke kunnet verificere den.
- → **ALVOR: blokerer** før login i klassen; **ikke** for Kims afprøvning som gæst.

**HUL 10 – Testkrog → LUKKET**
- `?test=1&alle=1`, `?alle=1` og `?test=1&quest=…` giver alle 1 åben bane og ingen `window.__rv`.
- `BANK/H/T/RAW/SV` kan ikke nås fra konsollen, fordi scriptet ligger i en blok.
- **Rest (kosmetisk i beta):** Jeg dekodede alle data og låsekoder med 5 linjer Python, fordi nøglen står i klartekst ved siden af. En elev, der indsætter kildeteksten i en chatbot, kan gøre det samme. Facit bør på sigt hentes fra serveren.

**HUL 11 – "I" afslører sætningsstart → LUKKET**
- "I" står ikke i navnelisten. De to R1-tekster med *I* midt i (R1-2-07/08) er pronomenet midt i sætningen og afslører intet.

**HUL 12 – Mobilmenu → LUKKET**
- På 390 px er menuen et fast felt i bunden (770–844). Det valgte mellemrum ligger over den (680–714), og knapperne er 48 px høje.
- Ingen vandret scroll på kort, bane eller lås (`m_menu.png`, `m_laas.png`).

---

## Nye huller

**HUL 13: Sikre markeringer dømmer korrekt tekst forkert, og eleven kan ikke komme videre uden at gøre teksten forkert.**
- **Hvor:** `motor.js` `tekstretter()`, de tre fælles regler med `sikker: true`.
- **Reproduceret** (elevsidens `MOTOR` + UI i `dintur_ordenstal.png`). Alle markeringer nedenfor er `[sikker]`:

| Korrekt elevtekst | Markering |
|---|---|
| *Vi kom på en **2. plads** i turneringen.* | "Her begynder en ny sætning. Skal ordet have stort?" |
| *Kampen er lørdag den **3. juni** på stadion.* | samme |
| *Billetten koster 50 **kr. og** …* / *20 **min. og** …* / ***Kbh. og** …* | samme |
| ***12 drenge** mødte op til træning.* | "Starter teksten med stort bogstav?" |
| *Han råbte: »Kom **nu!«*** | "Mangler der et tegn til sidst?" |

- I UI'et er der kun knappen "✏️ Ret det i teksten", og "Gem og fortsæt" er låst. Første gang en bane spilles, er der ingen "Spring over".
- Ordenstal, datoer og "kr." er hverdagssprog i netop kampreferat, opslag og nyheder. Det er Din tur-opgaverne i verden 1–2.
- Konsekvensen: eleven skriver *2. Plads* for at komme videre og lærer forkert. Det strider direkte mod Kims krav "må spørge, ikke dømme forkert" og mod DESIGN ("hjælper, ikke dommer").
- → **ALVOR: blokerer** (for elever – og Kim vil selv ramme det)
- → **ANVISNING** (`motor.js`):
  1. Stort efter punktum: spring helt over, når tegnet før punktummet er et ciffer (`/\d\.$/`). Gør det kun sikkert, når ordet før er et almindeligt ord på ≥4 bogstaver. Ellers en almindelig markering med "Det er rigtigt".
  2. Udvid forkortelseslisten med `kr|min|sek|t|km|m|kg|g|l|stk|tlf|kbh|d|jf|etc|mv|inkl|ekskl|vha|ift|bl|sml`.
  3. Stort begyndelsesbogstav: spring over, når teksten starter med et tal.
  4. Tegn til sidst: godkend `/[.?!]["»«”'’)]*$/`.
  5. Læg de 8 sætninger ovenfor ind i `test/test_motor.js` som "skal være umarkeret", og tilføj en UI-test: "korrekt tekst med ordenstal kan gemmes".

**HUL 14: Regelspørgsmål på korrekte sætninger. De kan afvises, men de er hyppige og leder eleven forkert.**
- **Reproduceret:**
  - **R2:** *Efter kampen gik Sara og jeg hjem.* · *I går spillede min bror og jeg fodbold.* · *Han sagde at du og jeg skal spille sammen.* → spørgsmål ved *og*. Venstresiden har et verbum, men *og* binder to grundled, ikke to sætninger. Det rammer netop R2-verdensopgaven (kampreferat).
  - **R4:** *Træneren siger, at vi er klar. Vi håber at vinde på lørdag.* → markerer det **korrekte** *siger, at* som inkonsekvent, fordi *håber at vinde* (infinitiv, ingen ledsætning) tælles som et startkomma-sted. Det rammer også R4-verdensopgaven, der beder om "siger at/tror at". Med 2 mod 1 markeres i stedet *håber at* → eleven skriver *håber, at vinde*.
  - **R5:** *Jo hurtigere vi løber, jo før er vi hjemme.* → spørgsmål ved *Jo*.
- → **ALVOR: vigtig**
- → **ANVISNING:**
  - **R2:** Kræv også, at ordet efter grundleddet er et verbum (`VERB.test(m[4])`). Så forsvinder *og jeg hjem / og jeg fodbold*, mens *og han kom* stadig fanges.
  - **R4:** Tæl kun *at/om*, når der følger et grundled: `(at|om)\s+(jeg|du|han|hun|vi|I|de|den|det|der|man|min|mit|mine|hans|hendes|deres|vores|\p{Lu}\p{L}*)`.
  - **R5:** Spring over, når ordet efter *Jo* ender på *-ere* eller er *før/flere/færre/mere*.

**HUL 15: Kosmetiske fund i indhold og tekst.**
- R4-3-03, forklaringen: "Det skal komma foran og også, når en ny sætning følger." er ikke god dansk → "Der skal også komma foran *og*, når en ny sætning følger."
- Låsetekstens "Sæt mindst 3 tegn for at aflevere" står i grå på grønt felt. Kontrasten er lav i Sportsklubben (`desk_R1.png`).
- → **ALVOR: kosmetisk**

**HUL 16: Finalelåsen gemmer sig, og toasten dækker slutskærmen.**
- Efter bane 10 er knappen "🔐 Åbn kapitlets lås" skjult på slutskærmen (`$("eNext").hidden = i >= 9 || …`). Eleven skal selv finde låsen på kortet – lige ved klimaks.
- "Niveau op …"-toasten på 70 px ligger oven på slutskærmens overskrift.
- → **ALVOR: kosmetisk**
- → **ANVISNING:**
  - `$("eNext").hidden = !needLock && (i >= 9 || !open(i + 1));`
  - Flyt toasten til `bottom:24px`, eller luk den, når `sEnd` vises.

---

## Den dygtige elev – kapitel 1–2 og hele spillet
- **Gennemført uden urimelige fælder:**
  - 8. klasse: alle 10 baner, 8/8 i hver, 5 låse og finalen. 7. klasse: kapitel 1–2 med fejl → ret til virker hver gang.
  - Facit med begge startkomma-systemer i R4 godkendes altid.
  - Spor-spørgsmål med hint virker.
  - Quests (Deadline, Scoop og Trykfejl) er fagligt rigtige.
  - Mine 10 korrekte Din tur-tekster gav 0 markeringer.
- **Den eneste urimelige fælde i normalt spil** er tekstretteren, når eleven skriver ordenstal, datoer, kr./min. eller starter med et tal (HUL 13), og de hyppige R2/R4-spørgsmål (HUL 14).

## Låsene – fair for en 13-årig?
| Lås | Kode | Fair ud fra sporene? | Kun ét svar? |
|---|---|---|---|
| 1 | Avisen | Ja (*tidligt hver morgen* + *blæk og nyt papir*), men svaret står på kortet | Ja, men *avis* afvises |
| 2 | Korrekturlæser | Ja – god deduktion (alibi, ingen nøgle, beholdt nøgle) | Ja |
| 3 | Bent | Ja, men for let (to navne, negation) | Ja |
| 4 | Tolv | Ja – kræver at kombinere to spor, gode afledere | Ja, men *fredag klokken tolv* og *kl. 12.00* afvises |
| 5 | Ellen Vinter | Ja | Ja, men *Vinter* afvises |

## Andet at vide (ikke huller i betaen)
- Fremskridt (stjerner, låse, mønter) ligger kun i browserens localStorage, også for loggede ind (`rv-<alias>`). På delte skolecomputere følger fremskridtet ikke eleven. Det bør gemmes på serveren, før klassebrug.
- En gæst kan give sig selv stjerner i DevTools (localStorage). Lærerens data (`record_answer`) påvirkes ikke.

## GODKENDT
- Mellemrumsmotoren (parse/grade/facit) på alle 10 baner, inkl. R4-systemvalget og at R3 er fri.
- Låsen ≥60 %, ≥1 påkrævet tegn i hele banken (224/224) og `build.py`'s afvisning.
- Ret til (røde felter, rigtigt tegn efter 2. fejl, kun første forsøg tæller), vælg-opgaver og spor-spørgsmål med hint.
- Trykfejl-jagt (R1 uden komma), quests og møntøkonomien (5/8/10).
- Kodefeltet som mekanik, hint og mønster, spor i låsen, "Tilbage til kortet" og finalen.
- R4-banken fagligt (30/30), historien og kapitelintroerne.
- Testkrogen er fjernet, og data kan ikke nås via globale variabler.
- Mobil 390 px: menufelt i bunden, ingen vandret scroll, 30×40-mellemrum på touch. Guldstjerner, "Bane N", lærersiden uden CDN.
- Stabilitet: 0 sidefejl i alle kørsler.

## Konklusion til lead
**Klar til at Kim selv spiller: Nej – først efter én kort rettelsesrunde.**
- **Skal rettes først:** HUL 13. Det er små ændringer i `motor.js`, men de rammer direkte Kims krav "må spørge, ikke dømme forkert", og Kim vil selv ramme dem i kampreferatet.
- **Bør rettes i samme runde (alle små):**
  - HUL 14 (R2-verbum, R4 kun med grundled, R5 "Jo -ere")
  - HUL 6a+b (skjul låste verdensnavne, bredere koder og "indeholder")
  - HUL 16 (lås-knap efter bane 10)
- **Kan vente til efter Kims afprøvning:** HUL 2 (copy-paste, `?dintur`), HUL 6c (lås 3 → UGLE), HUL 15.
- **Før klassebrug med login:** HUL 9 (database) og fremskridt på serveren.
