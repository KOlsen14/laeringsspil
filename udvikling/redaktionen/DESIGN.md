# Tekstværkstedet – spildesign v1 (7.–8. klasse)

Arbejdstitel i mapper og kode: `redaktionen`. Spillets navn for eleverne: **Tekstværkstedet**.
Grammatik i kontekst: eleven er tekstretter for skiftende "kunder" – en avis, men også en gyserforfatter, en sportsklub, en youtuber, en kok og en ven på sms. Redaktion er ÉN verden blandt flere, ikke rammen for alt (Kims ønske).

## Version
**Beta = single player** (Kims beslutning 15.12.2026). Bygges, så den hurtigt kan rettes til efter afprøvning. Holdspil kommer bagefter (se sidst).

## Mysteriet (rammen, escape room-stil)
Byens tekster er blevet saboteret: nogen – "Skyggen" – fjerner tegnene i alt, der bliver skrevet, så beskeder bliver misforstået. Eleven er tekstretter og detektiv. Hver verden er ét kapitel med en lille gåde: de rettede tekster indeholder spor (hvem, hvor, hvornår), og først når teksten er tegnsat rigtigt, giver sporet mening (fx afhænger "hvem der kommer" af kommaet). Hver verden slutter med en lås: eleven skriver en kode (ét ord, navn eller tal), som kun kan findes ved at kombinere kapitlets spor. Ingen multiple choice – låsen må ikke kunne gættes. Sidste verden afslører Skyggen. Mystikken må aldrig skygge for fagligheden: hvert spor kræver, at teksten er rettet og forstået.

## Læs og forstå (fra start, ikke senere – Kims ønske)
Grammatik i kontekst er hovedsagen (ca. 70 % af tiden). Resten er læseforståelse, der bygger på de samme tekster:
- **Spor-spørgsmål** efter udvalgte tekster: "Hvad ved vi nu om Skyggen?" (læse på linjerne).
- **Læs mellem linjerne**: hvad antyder afsenderen, hvordan har personen det, hvad er der ikke sagt (inferens, vælg-opgave med præcis ét forsvarligt svar og en begrundelse).
- **Fortolk**: hvad betyder et billedligt udtryk, hvorfor er der korte sætninger her (kobling til R10).
Spor-spørgsmålene skal besvares, før man kommer videre, men forkerte svar giver ny chance med et hint – ingen straf ud over mindre mønter. Kapitlets lås er et kodefelt (se Historien – format).

## Kerneloop
Verdenskort → bane (A→B, 8 tekster, ca. 3 min) → stjerner (5/7/8 rigtige af 8) → næste bane låses op med første stjerne.
Hver tekst: eleven klikker i mellemrummene og sætter tegn (eller klikker ord til stort bogstav, eller vælger mellem versioner). **Låsen (Kims krav):** "Aflever"-knappen er låst, indtil eleven har sat mindst 60 % af det antal tegn, teksten kræver (R7: klikket mindst 60 % af de store bogstaver; R8: sat mindst ét afsnit). Man kan altså ikke klikke sig videre uden at arbejde. Hver klik/stort/afsnit-opgave skal have mindst ét påkrævet tegn (build.py afviser andet). **R4:** eleven vælger først "Med startkomma" eller "Uden startkomma" (to knapper over teksten); Aflever er låst indtil da, og teksten bedømmes mod det valgte system.
Efter "Aflever" → feedback: rigtige mellemrum grønne, forkerte røde med kort forklaring (uden at vise løsningen).
**Ret til:** Eleven skal rette de røde, før teksten "går i tryk". Anden fejl samme sted → det rigtige tegn vises, og eleven sætter det selv. Point og niveau tæller kun første forsøg; rettelsen er læring.
Rigtigt = alle mellemrum rigtige i første forsøg. Tid er kun en lille bonus.

## Din tur (lille skriveopgave med indbygget tekstretter)
Til sidst i hver bane (ikke efter hver tekst): én skriveopgave med en ramme. Længden stiger gradvist – en gylden middelvej, ikke én linje og ikke en stil (Kims ønske): verden 1 = 2 sætninger, verden 2–3 = 3–4 sætninger, verden 4–5 = 4–6 sætninger fordelt på to afsnit (ca. 40–70 ord). Efter hver verdens anden bane kommer en lidt større **verdensopgave** (5–6 sætninger), der samler begge baners regler. Rammen giver indhold og start, så eleven bruger tiden på tegnene, ikke på at finde på. Eksempel: fx "Skriv to sætninger til klubbens opslag. Den ene skal begynde med *Når* eller *Hvis*."
- Tekstretteren tjekker regelbaseret: stort begyndelsesbogstav, slutpunktum/?/!, banens regel (R1: spørger "Kunne der stå punktum her?" ved komma mellem to sætninger uden bindeord – dømmer ikke; R2: komma foran og/men/for/så/eller når der følger et nyt grundled+udsagnsled – heuristik; R3: komma efter indledende ledsætning; R4: konsekvent startkomma; R5: komma i opremsning/tiltale; R6: replikmønstre; R7: stort efter punktum + navne fra listen eleven selv skriver; R8: mindst to afsnit).
- Markerer mistænkte steder med gult og et spørgsmål ("Står der en ny sætning her?"). Eleven skal tage stilling til hver markering (ret eller "Det er rigtigt") før videre.
- Tekstretteren er en hjælper, ikke en dommer: den kan tage fejl, og den siger det. Teksten gemmes og vises på lærersiden, så læreren kan se elevens egne sætninger.
- Eleven skal skrive mindst det antal sætninger, rammen kræver (tælles på slut-tegn). Volapyk (ord uden vokaler, samme ord igen og igen) afvises venligt.
- Stort begyndelsesbogstav, stort efter punktum og tegnet til sidst er sikre fejl: de SKAL rettes og kan ikke afvises med "Det er rigtigt". Regelmarkeringerne (R1–R8) stilles som neutrale spørgsmål ("Starter der en ny sætning her? Hvis ja, hvilket tegn passer?") – aldrig "så skal der komma".
- Ingen stavekontrol, ingen point for længde. Mønter: 5 for at gemme + 5, hvis eleven har rettet mindst én markering – aldrig flere mønter for flere markeringer, og ingen bonus for at rette en sikker fejl. Teksten afvises venligt, hvis den i høj grad er kopieret fra opgaven, hvorfor-kortet eller banken (≥50 % ord-tripler), eller hvis sætningerne i gennemsnit har under 4 ord. Kun to markeringer er sikre: første tegn er et lille bogstav, og teksten slutter uden . ? ! (evt. med afsluttende anførselstegn). Alt andet – også stort efter punktum – er spørgsmål, og ordenstal (2. plads), datoer (3. juni), forkortelser (kr., kl., Kbh.) og tekst, der starter med tal, markeres ikke. Lærerstyring af Din tur (fra/kortere pr. klasse) er et åbent punkt; i beta er Din tur altid til.

## Verdener og baner
| Verden | Karakter | Baner |
|---|---|---|
| 1 Sportsklubben | omklædningsrum, opslagstavle, bold | R1 Sætningsgrænser · R2 Komma mellem helsætninger |
| 2 Avisen | nyhedsdesk, trykkeri | R3 Komma efter ledsætning · R4 Startkomma (valgfrit, men konsekvent) |
| 3 Gyserforlaget | mørk bogreol, stearinlys | R5 Opremsning og særlige led · R6 Replikker |
| 4 Feedet | telefonskærm, likes, sms | R7 Store bogstaver · R8 Afsnit |
| 5 Studiet | mikrofon, on air-lampe, youtube-manus | R9 Sætningsværkstedet · R10 Tegn og betydning |
Teksttyperne varieres inden for hver verden (opslag, referat, opskrift, sms, novelleuddrag, nyhed, manus, brev), så det ikke bliver ensformigt.

Hver bane har et "hvorfor"-kort (vises før første tekst og kan åbnes igen): reglen på 2–3 linjer + ét eksempel fra VIDEN.md.

## Quests (Blooket-stil, mødes tilfældigt mellem tekster, kort forklaring)
- Deadline: næste tekst på 40 sek. – rigtigt giver dobbelt mønter.
- Scoop: vælg mellem en let og en svær tekst; svær giver 3× mønter.
- Trykfejl-jagt: tre ultrakorte sætninger, find den ene med fejl. Fejlen laves ved at FJERNE et påkrævet tegn eller et stort bogstav (eller ? → . i et direkte spørgsmål) – aldrig ved komma mellem helsætninger.
Quests er bonus, aldrig straf for de svageste: man taber ikke stjerner på en quest.

## Mønter og butik
Gæster gemmer i browseren (localStorage). Loggede ind elever får fremskridtet (stjerner, mønter, butik, historie) gemt på serveren og flettet ved login (flest stjerner pr. bane), så det følger eleven mellem computere.
Mønter pr. rigtig tekst (niveau 1/2/3 = 5/8/10; quests ca. 8, spor 5, lås 10), så en god bane køber ca. én ting i butikken. Butik: redaktørens udseende (kasket, briller, kaffekop-farve) og "hjælp" (viser én mellemrums-type: om der skal stå noget), kun i solo.

## Niveau
Pr. bane niveau 1–3, regel 4 af sidste 5 rigtige → op, ≤1 af 5 → ned (som Stavejagten; logges via record_answer). 7. klasse starter på niveau 1, 8. klasse på niveau 2 for R1–R3 (klassetrin fra login, ellers valgt på forsiden).

## Login og lærer
- **Eget login og egne klasser** (Kims beslutning): Tekstværkstedet har sit eget Supabase-projekt og bruger IKKE Stavejagtens database. Login med Tekstværkstedets klassekode + kaldenavn + 4-cifret kode. Gæst kan spille uden login (kun lokalt).
- Svar logges med `record_answer(p_token, p_qid, p_bane, p_niveau, p_correct, p_secs, p_context)` og bane R1–R10 (ingen `p_spil` – databasen er kun til Tekstværkstedet).
- Lærerside `redaktionen/laerer.html` er selvstændig: lærerkonto (opret/log ind med e-mail), opret klasse (navn + klassetrin), tilføj elever (autogenererede kaldenavne + 4-cifrede koder; rigtige navne kun i lærerens browser), nulstil kode, slet elev/klasse, klassekoden stort til tavlen, "Opsamling: hvad skal vi arbejde videre med?" (fokusområder, styrker, alle baner, hold til Grammatip, elevprofiler, udskrift og CSV) og elevernes egne tekster fra Din tur.

## Opgavebank – format
Én JSON-liste pr. producent. Hver opgave:
```
{"id":"R2-1-01","bane":"R2","niveau":1,"type":"klik","verden":"Skolebladet",
 "tekst":"...", "forklaring":"...", "delregel":"..."}
```
Vælg-opgaver (R6, R9, R10): `"type":"vaelg","opgave":"...","svar":["...","...","..."],"facit":"<den rigtige tekst, identisk med ét svar>"`.

### Markup i `tekst` (klik/afsnit/stort)
Teksten skrives KORREKT og færdig. Spillet fjerner selv banens tegn og lader eleven sætte dem.
- Banens tegn: R1 = `. ? !` mellem og efter sætninger (teksten må IKKE indeholde komma; menuen tilbyder ikke komma, se VIDEN §2); R2–R5 = alle komma i teksten; R7 = store begyndelsesbogstaver; R8 = `¶`.
- `(,)` = valgfrit komma (startkomma). I R4 bedømmes det mod elevens valgte system (alle eller ingen). I andre baner er hvert `(,)` rigtigt både med og uden – kun R4 kræver konsekvens.
- `¶` = påkrævet nyt afsnit (kun R8, står efter sætningens slutpunktum, med mellemrum på begge sider). `(¶)` = valgfrit.
- Andre tegn (punktum i R2–R5, komma i R7/R8, anførselstegn) står fast og er ikke opgaver.
- Ingen bindestreger, tal med punktum (1.000), forkortelser med punktum (fx, bl.a.) eller ellipse – de forvirrer mellemrumsmotoren.
- R7: alle ord vises med lille bogstav; eleven klikker de ord, der skal have stort. Ingen ord med stort bogstav inde i ordet (fx "TikTok", "iPhone").

## Teknik
Én HTML-fil `redaktionen/index.html` bygget af `udvikling/redaktionen/build.py` fra `spil_skabelon.html` + `bank/godkendt_*.json`. Lærerside `redaktionen/laerer.html` redigeres direkte. Ingen anden byggekæde.

## Holdspil (efter beta)
Hold på 3–4 med hver sin computer og holdkode (Talløbet-mønstret: broadcast, ingen database, sikker.js). Puslespil: hvert medlem har sin del af teksten/sporene, holdet må tale sammen for at løse låsen. Roller skifter pr. kapitel (tegnsætter, detektiv, kontrollant). Kun holdets fælles fremskridt vises – ingen individuel rangliste, ingen udskamning. Individuelle svar logges stadig til læreren. Kobles til Kims arbejde med godt gruppearbejde (formålsanker, tjek-ind, roller).

## Historien – format (`bank/historie.json`)
```
{"titel":"...","intro":"2-4 sætninger om Skyggen","kapitler":[
 {"verden":"Sportsklubben","titel":"...","intro":"2-4 sætninger",
  "spor":[ {"id":"S1-1","bane":"R1","tekst":"<klik-markup som banens bank>","forklaring":"...","delregel":"...",
            "spoergsmaal":{"type":"laes|mellem|fortolk","opgave":"...","svar":["a","b","c"],"facit":"a","hint":"...","forklaring":"..."}} ],
  "laas":{"opgave":"Hvilket ord/navn/sted peger sporene på? Skriv det som kode.","kode":["<accepteret kode>","<variant>"],"facit":"<vises når låsen er åben>","hint":"...","svar":["...","...","..."]},
  "slut":"2-3 sætninger"} ]}
```
- 4 spor pr. kapitel (2 pr. bane i verdenen). Spillet blander de 2 spor ind blandt banens 8 tekster (position 3 og 7).
- Sporteksten følger nøjagtig samme markup- og kvalitetsregler som banens bank. Spørgsmålet kræver, at teksten er læst og (for nogle) rigtigt tegnsat.
- Låsen er et kodefelt: eleven skriver koden (ét ord, navn eller tal), som kun kan findes ved at kombinere kapitlets spor. `kode` er en liste med koden og naturlige synonymer (fx avis, trykkeriet; tolv, 12, kl. 12). Sammenligning uden store/små bogstaver, accenter og mellemrum, og én tastefejl er tilladt (koder på 4+ tegn). Et kort svar (≤6 ord), der INDEHOLDER en kode som hele ord, godkendes ("fredag kl. 12.00"), men ikke hvis det også nævner en afleder fra `svar`. Låste verdener vises på kortet som "???", så navnet ikke afslører en kode. Efter 2 forkerte vises `hint`, efter 4 forkerte kodens første bogstav og længde. Låsen viser elevens spor (hele teksten + svaret). `svar` bruges ikke i beta (kun som reserve).
