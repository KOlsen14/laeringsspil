# RAPPORT – Pakke 3: Holdkamp (v3.1)
Gren: v3-pakke3 (worktree /home/claude/wt3). Status: I GANG.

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
| B15 | Navneskilte stables, når de ville overlappe; navne 22 px på projektoren | gulv `tegn` |
| B17 | `n` = max(online ved start, antal der har svaret) | vaert `rundePoint` |
| B18 | Låsforsøg pr. elev = ceil(holdets forsøg / online) | vaert `maksElev` |

## Test
- Reviewerens scripts er kopieret til test/last/revB/ og tilpasset (stier; LIVE-elevsiden er nu en IIFE, så scripts bruger testbygget og `__hk`; last.js-botterne følger den nye protokol).
