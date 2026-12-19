# Review: Sætningsretteren (`saetning.js`) – uafhængigt blindtest

**Reviewer:** dansklærer/FP9-censor-rolle, har ikke bygget værktøjet. Testsættet blev skrevet og gemt **før** `saetning.js` og projektets egne testsætninger blev læst.
**Testsæt:** `/home/claude/arbejde/saetning_uafh/uafhaengigt_saet.json` (100 elevrealistiske sætninger/korte tekster)
**Kørsel:** `/home/claude/arbejde/saetning_uafh/koer.js` → `resultat.json` + `out.txt` (ingen ændringer i repoet)
**Norm:** DSN "Komma – basisreglerne" (sept. 2025) + spillets valg om at startkomma altid kræves (DESIGN_V3 §2). DSN: startkomma er valgfrit i almindeligt skriftsprog, komma mellem helsætninger med og/men/eller/for/så, komma om indskud. Sikkerhed: høj for de regler, der testes her.

## Sammensætning
| Gruppe | Antal |
|---|---|
| Korrekte | 50 |
| Med fejl (63 forventede enkeltfejl) | 47 |
| Tvivl: komma mellem helsætninger uden bindeord (tilladt efter DSN; må kun spørge) | 3 |

## Tal
| Mål | Resultat | Krav |
|---|---|---|
| Falske **sikre** fejl på korrekte sætninger | **0 / 50** | 0 – **opfyldt** |
| Falske spørgsmål på korrekte sætninger | 2 / 50 (#30, #35) | lavt |
| Forventede fejl fanget (sikker fejl eller spørgsmål) | **55 / 63 = 87 %** (49 som sikker fejl, 6 som spørgsmål) | – |
| Fejlsætninger med mindst én fejl fanget | 43 / 47 = 91 % | – |
| Korrekt fundet struktur (antal HS/LS/indskudt) – korrekte sætninger | 47 / 50 | – |
| Korrekt fundet struktur – alle 100 | 93 / 100 | – |
| Tvivlsætninger håndteret som venligt spørgsmål (ikke fejl) | 3 / 3 | – |
| Fejl placeret på forkert sted | 0 | – |

Samlet dom: **Klar til brug i spillet.** Tre ting bør dog rettes før bred brug: overbelønning ved falsk ledsætning (#35), punktum med lille bogstav efter (#90) og den misvisende besked "mangler hovedsætning" ved indskud uden kommaer (#84).

## Hver fejlbedømmelse (sætning → værktøjet sagde → det burde sige)

### A. Falske spørgsmål og forkert struktur på korrekte sætninger
1. **#35** "Bogen, som vi læser i dansk, handler om en dreng, der flygter fra krigen."
   → spørgsmål "Starter der en ledsætning ved 'om'?" + struktur HS+LS-indskudt+LS+**LS**, niveau 5, **8 point** ("mesterkonstruktion").
   → Burde være HS+LS-indskudt+LS, niveau 4, 5 point, og intet spørgsmål. *Handler om* er en forholdsordsforbindelse (*om* er forholdsord). **Belønningen er for høj.**
2. **#30** "Jeg vil gerne vide, hvorfor vi skal have så mange lektier."
   → spørgsmål "Kommer der en ny hovedsætning efter 'så'?" + struktur HS+LS+HS-sideordnet, niveau 3.
   → Burde være HS+LS, niveau 2, intet spørgsmål. Her er *så* et gradsbiord (*så mange*).
3. **#18** "Det var den bedste dag, jeg nogensinde har haft."
   → HS, niveau 1, og eleven får rådet "Byg videre med en ledsætning".
   → Burde være HS+LS (ledsætning uden indleder, *som* er udeladt), niveau 2. Eleven har **lavet** en ledsætning, og så er rådet forkert. Belønningen er for lav.

### B. Fejl der ikke blev fanget
4. **#58** "Han er lige så høj, som sin far." → intet.
   → Burde spørge: "Kommer der et udsagnsled efter 'som'? Hvis ikke, er det en sammenligning, og så skal der ikke komma."
5. **#81** "Vi tog til Aarhus, for at se en koncert." → intet (samme ved ", for at …, og det var fedt").
   → Burde spørge: "*for at* + navnemåde er ikke en ny sætning – skal kommaet væk?"
6. **#66** "Det var den bedste dag jeg nogensinde har haft." → intet. Samme årsag som #18.
   → Burde helst spørge: "Starter der en ledsætning ved 'jeg'? Så skal der komma." Det er svært at afgøre, så et spørgsmål er nok.
7. **#74** "Hvad laver du i weekenden." → intet.
   → Burde spørge: "Er det et spørgsmål? Så skal det slutte med spørgsmålstegn." Hv-ord eller udsagnsled først i sætningen giver et sikkert signal.
8. **#84** "Min mormor der bor i Vejle fylder 80 år på søndag."
   → startkomma fanget, men **ikke** kommaet efter *Vejle*. Struktur HS+LS, og eleven får det misvisende spørgsmål "Der er en ledsætning, men mangler der en hovedsætning?".
   → Burde finde HS+LS-indskudt og sige "sæt også komma foran 'fylder'". Den nuværende besked forvirrer en 13-årig, fordi hovedsætningen jo er der. (#53 og #78 med *som* virker. Fejlen gælder *der*-indskud uden nogen kommaer.)
9. **#90** "i går var vi i Legoland. det var sjovt." → teksten læses som **én** sætning. Kun det første lille bogstav markeres, struktur HS.
   → Burde blive til 2 sætninger med to sikre stort-bogstav-fejl. Splitteren deler tilsyneladende kun ved punktum, når der følger stort bogstav. Det er en klassisk elevfejl, som værktøjet derfor overser.
10. **#94** "Jeg har, en hund der hedder Bob." → startkomma foran *der* fanget, det overflødige komma efter *har* ikke.
    → Burde spørge eller markere: "Komma mellem udsagnsled og genstandsled? Det skal væk."
11. **#89** "… til københavn …" → kommaerne er fanget, men det lille bogstav i et bynavn er ikke.
    → Lav prioritet: det kræver en navneliste. Det kan bare noteres som en kendt begrænsning.

### C. Fanget, men beskeden kan blive bedre
- **#93** "æbler, pærer, og bananer": spørgsmålet taler om "nyt grundled efter 'og'". Ved opremsning burde det lyde: "I en opremsning skal der ikke komma foran 'og'."
- **#59/#60/#92** (lille forbogstav eller manglende punktum): giver stadig 1 point og ros. Det følger designet (point afhænger kun af komma), men det sender et blandet signal. Overvej at holde point tilbage ved sikre andreFejl, eller vis rosen først, når de er rettet.

### D. Det der fungerede godt
- Alle 23 sikre startkomma- og slutkommafejl blev ramt præcist, også *efter at*, *selv om*, *hvem der*, *hvad* og to ledsætninger efter hinanden.
- Navnemåde-fælden (*til at se*, *lide at spille*, *for at se*) gav 0 falske fejl. Kommaet foran *at* + navnemåde blev fanget som spørgsmål.
- *Der* som foreløbigt grundled, sammenligning med *som*, forkortelser (*bl.a.*, *kl. 15.30*), replik, *Ok,*, *Hej Sofie.* og spørgsmål gav ingen falske alarmer.
- Komma mellem helsætninger uden bindeord fik et venligt spørgsmål og ingen dom (stemmer med DSN).
- Beskederne er korte, konkrete og peger på et bestemt ord ("sæt komma foran 'bliver'"), og *ledsætning* forklares i elevsprog. "Næsten! Tjek kommaet foran 'at'." passer til en 13-årig.

## Konstruktionspoint – belønnes det rigtige?
Trappen HS (1) < HS+LS (2) < HS+indskudt (3) < HS+2 LS (5 p) < 3+ LS (8 p) fungerer i de 47 korrekt analyserede sætninger. Point gives kun, når der ikke er sikre kommafejl. Det er godt, og "Næsten!"-beskeden bevarer niveauet. Afvigelserne skyldes kun forkert analyse: #35 får 8 point i stedet for 5, #30 får 3 i stedet for 2, og #18 får 1 i stedet for 2. Bemærk også, at **to korrekt kommaterede helsætninger** (*…, men …*) giver samme point som én enkelt helsætning (1). Kim vil belønne længere konstruktioner, så det er lidt snævert.

## De 5 vigtigste forbedringer
1. **Forholdsord + *om/så* må ikke starte en ledsætning eller helsætning.** Efter et udsagnsord med fast forholdsord (*handler om, tænker på …*) skal *om* ikke læses som indleder, med mindre grundled + udsagnsled følger. *Så* + tillægsord/biord (*så mange, så hurtigt*) er et gradsbiord. Det fjerner begge falske spørgsmål og overbelønningen (#30, #35).
2. **Sætningsdeling ved ". " + lille bogstav.** Del sætningen, med mindre ordet før punktummet er en kendt forkortelse (bl.a., f.eks., kl., osv., ca.), og markér det lille bogstav som sikker fejl (#90). Det er en af de hyppigste fejl i udskolingen.
3. **Indskudt *der*/*som* uden nogen kommaer.** Når HS-grundled + *der/som* + udsagnsled … + nyt udsagnsled i bøjet form følger, skal det genkendes som LS-indskudt og give "komma foran 'fylder'". Fjern "mangler hovedsætning"-spørgsmålet, når en HS faktisk findes (#84).
4. **Nye spørgsmål for overflødigt komma:** ", som" uden udsagnsled efter (sammenligning, #58), ", for at" + navnemåde (#81), komma lige efter udsagnsled/før genstandsled (#94), og punktum efter et hv-spørgsmål/omvendt ordstilling (#74). Det skal kun være spørgsmål, så kravet om 0 falske fejl ikke er i fare.
5. **Ledsætning uden indleder og belønning af sideordning.** Genkend "navneord + (komma) + jeg/du/han/… + udsagnsled" efter en superlativ eller *den/det* som mulig ledsætning (spørgsmål ved manglende komma, HS+LS ved komma, #18/#66). Overvej desuden at give HS+HS med korrekt komma 1,5–2 point i stedet for 1, så sideordning også belønnes. Hold desuden point tilbage, så længe der er sikre stort-bogstav- eller slut-tegn-fejl.
