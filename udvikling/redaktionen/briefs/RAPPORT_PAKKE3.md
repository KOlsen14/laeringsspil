# RAPPORT – Pakke 3: Holdkamp (v3.1)
Gren: v3-pakke3 (worktree /home/claude/wt3). Status: FÆRDIG (21.12.2026).

## Rettet (løbende)
| # | Rettelse | Hvor |
|---|---|---|
| B8 | »Ny kamp med samme hold«: `nyt.v = gamle.v + 1` (+ blok og nulstillet gulv) | vaert `opret()` |
| B13 | Gulvet kun aktivt med P fra DENNE runde (`rundeAktiv`); første position 0–3 s efter ny P; spredP over 5 s (blandet rækkefølge); tilstandsbudget 16 → 10 (loft 4 s); hele klik-stien i én besked (`pak` med op til 6 knæk, `skridt` følger stien); ingen besked ved ankomst; ingen `sendHold` ved løst del; ved kode kun ved hint; token-bucket 30/s (lån ved fase-skift); posMs de første 10 s = alle online | gulv, vaert, elev |
| B5 | Døren kræver kun aktive elever (bevægelse/handling inden for 60 s; alle sættes aktive ved rundestart) og mindst min(2, online); læreren ser »venter på …« pr. hold | vaert `vedDoer`, elev `hvemVed` |
| B6 | Nye elever midt i kampen: højst 2 pr. 10 s, højst 6 pr. hold, 40 i alt; knap »Fjern frakoblede« (lobby + runde) | vaert |
| B7 | `#fp=` (6 bytes SHA-256 af værtens nøgler) i QR-linket; eleven godtager kun den nøgle. Uden fp: lås først efter 2 gyldigt signerede tilstande fra samme nøgle og ingen anden nøgle (ellers »Tjek koden«). Gemt nøgle bruges kun, hvis den passer til fp | vaert `fpAf/tegnQR`, elev `vaertOK` |
| B14 | Stop sendes straks (også »kort tur« der stoppede før start blev sendt); kode/del/smed bærer elevens position (`snap`, godtaget inden for fart × dt) | elev `sendPos/minPos`, vaert `snap` |
| B4 | Fartkontrol i `modtagPos` (FART × (dt + 0,5 s) + 40 px fra sidst godkendte); umulig position → værten retter eleven (nyt `gn`); afstandstjek ved sedlen (R_SEDDEL + 60); elevkoden i IIFE | vaert, elev |
| B19 | pos bærer `n`; værten afviser pos fra før seneste placering | vaert `modtagPos` |
| B2 | Elimineringslåse kræver 4/4 dele | vaert `deleFoerKode` |
| B1 | Afsnit-dele: pause allerede efter 1. forkerte forsøg | vaert `svarDel` |
| B9/B10 | »Runde N – henter jeres mission …« mens P er gammel; `erMed` kræver P i runde/tavle | elev |
| B12 | Hold med 0 point gemmes ikke på highscoren | vaert `gemHighscore` |
| – | Elev, der kommer tilbage efter frakobling, overtager dele uden ejer (fundet under fravaer.js) | vaert `modtag` |
| B15 | Navneskilte stables, når de ville overlappe; navne 22 px på projektoren | gulv `tegn` |
| B17 | `n` = max(online ved start, antal der har svaret) | vaert `rundePoint` |
| B18 | Låsforsøg pr. elev = ceil(holdets forsøg / online) | vaert `maksElev` |

## Test
- Reviewerens scripts er kopieret til test/last/revB/ og tilpasset (stier; LIVE-elevsiden er nu en IIFE, så scripts bruger testbygget og `__hk`; last.js-botterne følger den nye protokol).

- `node test/test_holdkamp.js`: **139 ✓, 0 FEJL** (før 128). Nye tjek: B8 ny kamp (eleverne følger med), B7 fp (rigtig/forkert), fartkontrol (teleport afvist + rettet), IIFE, B5 (inaktiv elev kræves ikke), de 12 rigtige missioner (facit + låse), stibesked. Testen kører værten med `&fri=1` (teleport-hjælperne).
- Reviewer-scenarier (test/last/revB): nykamp.js ✓ (eleverne i lobby og runde efter ny kamp); skift.js ✓ (afvigelse 0 px, før: startplads overskrevet); snyd.js: A teleport afvist, B 0/4 dele fra døren (før 4/4), D spøgelsesfane: læreren ser »venter på E-fane2« og efter 60 s kræves den ikke, C falsk vært: uden fp ses 2 nøgler → eleven låser ikke (»Tjek koden«), med QR-link (#fp) kommer eleven med; E 55 spøgelser → 12 elever (2 nye/10 s, 6/hold), rigtig sen elev kommer med. fravaer.js: genindlæsning 3,7 s (før 10,7), ingen »ikke på et hold«-tekst ved rundestart, 0-point-hold gemmes ikke. (fk=10 i testen giver korte falske frakoblinger, fordi ping er 10–13 s – kendt, live er 25 s.)

## Trafik (last.js, egen mægler 40–500 ms, beskeder/s som Supabase tæller)
| | Før (review) | Efter, 3+ kørsler |
|---|---|---|
| 30 elever, rundestart 2 | 117 / 125 (blandet), 103 (taster) | 61 / 63 / 69 (blandet), 71 (taster) |
| 30 elever, rundestart 1 | 59–79 | 69 / 59 / 61, 63 (taster) |
| 30 elever, midt i runden spids | 69–85 | 75 / 79 / 69, 71 (taster) |
| 30 elever, gennemsnit | 30,9 | 28,2–28,5 (taster 30,2) |
| 15 elever, spids (alle faser) | 52–54 | 44 / 42 / 44 |
| Figurforsinkelse 30, p90 hos anden elev | 492–743 px | 418–693 px |
Bemærk: midt-i-runden-spidsen ved 30 er under 80, men margen er lille (79 i én kørsel). Botterne i last.js er tilpasset den nye protokol.

## Ikke testet
- Rigtig Supabase-server (test_rigtig_server.js ikke kørt – kræver net til supabase.co; botterne dér følger heller ikke den nye pos-protokol endnu).
- Efter merge med pakke 2: byg igen (holdkampen indlejrer saetning.js) og kør test_holdkamp + last.js igen.
- DoS med spøgelser er dæmpet (2/10 s, 6 pr. hold, 40 i alt), ikke umulig; læreren kan fjerne med ✕ / »Fjern frakoblede«.
