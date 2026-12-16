# Tekstværkstedet v2 – open world (Kims beslutning 15.12.2026)

Erstatter banekortet. Alt fagligt fra v1 genbruges (motor.js, de 300 censurerede opgaver, historien, låse, Din tur, tekstretter, login, lærerside, fremskridt på serveren).

## Kims ord
"Mere open world-baseret, hvor du skal læse små gåder, ledetråde og øve den kontekstbaserede grammatik, som så leder frem til en større opgave, evt. en tekst, som skal rettes til. Vi spiller interaktivt og bygger det op som små opgaver, som leder frem til noget større."

## Kerneidé
Eleven går rundt i byen **Havnstrup** (top-down 2D, canvas) som tekstretter-detektiv. Byen har 5 kvarterer (= de 5 kapitler/verdener). Hvert kvarter er en lille sammenhængende mission:

**Små opgaver → ledetråde → gåde → stor tekst → lås → næste kvarter.**

1. **Ankomst:** En person (NPC) giver en kort gåde/besked, der peger på, hvor man skal gå hen ("Find den, der altid står ved målet, når træningen er slut").
2. **Små opgaver (5–7 pr. kvarter):** Spredt i kvarteret: opslag på en tavle, en seddel på jorden, en sms på en bænk, en personale-dør, et skilt. Hver er en kort tekst, der skal tegnsættes (bankopgave fra kvarterets baner) eller et spor fra historien. Når teksten er rettet, giver den en **ledetråd** (et ord, et sted, et tidspunkt) i notesbogen, og ofte en gåde, der peger videre.
3. **Navigationsgåder:** Små læse-gåder (læse på/mellem linjerne), der fortæller, hvor næste ting er. Man finder vej ved at forstå teksten – ikke ved en pil. (Notesbogen kan give et hint efter 2 forkerte besøg.)
4. **Den store tekst (kvarterets "boss"):** En længere tekst (100–160 ord, fx Skyggens saboterede nyhed, kampreferat, novelleuddrag), der rettes i 2–3 **korrekturrunder** – én pr. regel i kvarteret (runde 1 fx punktum/sætningsgrænser, runde 2 komma). Tidligere runders tegn står rettet, senere runders er fjernet. Låst aflevering og "ret til" som i v1. Når teksten er rettet, afslører den det sidste spor.
5. **Låsen:** Kodefeltet fra v1 (synonymlister), løses med ledetrådene fra notesbogen. Åbner næste kvarter (vej, bro, port fysisk på kortet).
6. **Din tur:** Én kort skriveopgave pr. kvarter, udløst af en NPC i fortællingen (fx "Skriv en besked til træneren …"), med tekstretteren fra v1.

Progression: kvarter 1 åbent; resten låses op. Sværhedsgrad stiger. Det adaptive niveau (1–3) styrer, hvilke bankopgaver de små opgaver trækker. Opgaver kan genspilles ("øvehjørne" i hvert kvarter med flere bankopgaver for mønter).

## Spilfølelse (motivation)
- Bevæg dig frit (piletaster/WASD + klik/tryk for at gå dertil). Tydelige "!"/"?" over ting og personer, der har noget.
- Små animationer, lyde (kan slås fra), notesbog der fyldes, kort over byen der afslører sig.
- Ingen ventetid, ingen straf ud over færre mønter. Fejl = venlig hjælp.
- Escape room-mystik: ledetråde der hænger sammen, aha ved låsen.
- 1 kvarter ≈ 15–20 min.

## Kvartererne
| # | Kvarter | Regler (runder i stor tekst) | Stor tekst (idé) |
|---|---|---|---|
| 1 | Sportsklubben | R1 sætningsgrænser → R2 komma mellem helsætninger | Klubbens saboterede kampreferat |
| 2 | Avisen | R3 komma efter ledsætning → R4 startkomma (eleven vælger system) | Forsiden, der blev trykt uden tegn |
| 3 | Gyserforlaget | R5 opremsning/særlige led → R6 replikker (vælg rigtig replik-linje i teksten) | Novelleuddrag med dialog |
| 4 | Feedet | R7 store bogstaver → R8 afsnit | Et blogindlæg/opslag i én lang klump |
| 5 | Studiet | R9/R10 som små opgaver; stor tekst: alle runder samlet (punktum, komma, stort, afsnit) | Skyggens tilståelse/manus – finalen |

R6, R9, R10 er vælg-opgaver og bruges som små opgaver; i store tekster bruges kun klik/stort/afsnit-runder (R6 i kvarter 3 som indlejrede vælg-trin i teksten: "Hvilken version af replikken er rigtig?").

## Indholdsformat – `bank/verden.json`
```
{"kvarterer":[{"id":"K1","navn":"Sportsklubben","baner":["R1","R2"],
  "ankomst":{"npc":"Træner Hansen","replik":"…","gaade":"…(peger på første sted)"},
  "steder":[ {"id":"K1-1","ting":"opslagstavle|seddel|bænk|skilt|dør|telefon|person","navn":"…",
      "foer":"kort tekst før opgaven (hvem/hvad)",
      "opgave":{"kilde":"bank","bane":"R1"} | {"kilde":"spor","id":"S1-1"},
      "ledetraad":"kort tekst der gemmes i notesbogen",
      "gaade":"kort læse-gåde der peger på næste sted (id)", "naeste":"K1-2", "hint":"…"} ],
  "stortekst":{"titel":"…","intro":"…","tekst":"<korrekt tekst med markup>","runder":["R1","R2"],
      "forklaringer":{"R1":"…","R2":"…"},"afsloerer":"det sidste spor"},
  "dintur":{"npc":"…","ramme":"…","bane":"R2","min_saetninger":3},
  "laas":"<brug kapitlets laas fra historie.json>"}]}
```
- Den store tekst følger VIDEN.md og bank-markuppen (`(,)` valgfrit startkomma, `¶` afsnit). Hver runde skal have mindst ét påkrævet tegn. R1-runde tilbyder ikke komma; tekster i runde R1 skal være skrevet, så hver sætningsgrænse er entydig.
- Sporene (S…) fra historie.json placeres som steder; resten af stederne trækker bankopgaver fra kvarterets baner.

## Teknik
- Canvas 2D top-down, tile-baseret by (egen simpel tegning i kode – ingen eksterne billeder), kamera følger spilleren. Kollision med huse/vand. Kvarterer adskilt af porte, der åbnes af låse.
- Opgaver vises som overlay-kort oven på kortet (genbrug v1's opgave-UI og motor.js).
- Fremskridt (fundne steder, ledetråde, runder, låse, position) i samme fremskridt-objekt som v1 (server for loggede ind).
- Én HTML-fil bygget af build.py som før. Lærersiden uændret (bane-koder R1–R10 i svar; store tekster logges som bane = rundens regel, qid = "ST-K1-R1").
- Test: Playwright kan gå rundt via en testkrog (kun testbuild), og doven elev-test: man kan ikke åbne næste kvarter uden at løse.
