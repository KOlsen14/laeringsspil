# REVIEW V3 – RUNDE 2 (ny uafhængig reviewer, 21.12.2026)
Kopi /tmp/rev2 (v3 @ ab745de), scripts /tmp/rev2_scripts. Lokal Postgres 16 (aldrig live). Testpakker: test_v2 0 fejl, test_holdkamp 0 fejl, test_saetning BESTÅET, blind_c 0 falske. Bygget igen: identisk.

## Fund
| Alvor | Fund | Reproduktion | Forslag (fil · sted) |
|---|---|---|---|
| VIGTIG | B7 kun delvist rettet. Uden `#fp` (eleven taster koden) låser eleven på den falske værts nøgle og sidder fast i "Forbinder …". Kun QR-linket beskytter. | b7.js: 3/3 elever, der taster koden, får `kamp:"x"` (angriberens) og vaertNoegle låst. Værten sender kun hvert 5. s i lobbyen, angriberen hvert 300 ms, så 2 falske tilstande når frem først. | holdkamp_elev `vaertOK`: lås aldrig uden fp. Vis i stedet fp som 3 tegn ved koden på tavlen ("52709-K3F"), og kræv dem ved indtastning. |
| VIGTIG | SQL: ved lige point vinder den nye stilling grundstillingen. Mønter, tips, udseende og historik kan nulstilles. | Server: 180 mønter fra øvehjørne (point uændret = K1 ank+dt). Ny computer, hentningen fejler, eleven når samme point → coins 180→0, tips 2→0, look nulstillet. Stjerner og owned bevares. Rammer især live v2, som ikke har noPush. | sql `rv_flet_fremskridt`: ved lige point, sammenlign først et andet mål, fx sum(stjerner) + antal owned + tips + sum(lvl). Lad først den nye vinde, når den ikke er lavere (et køb øger owned eller tips). Spejl i mock + klientens `flet`. |
| MINDRE | Dobbeltforbrug: en gammel fane med lige point og flere mønter gemmer efter et køb i en anden fane. Mønterne kommer tilbage, og varen beholdes (owned-union). | sqltest b5: 300 mønter + "guld". | Samme tie-break som ovenfor. |
| MINDRE | Fletningen har intet loft. Den flettede række kan vokse ubegrænset, og derefter kan elevens egen klient ikke gemme (>20000 tegn afvises). | 3 kald med nye maerker-nøgler gav en række på 59838 tegn. | `rv_gem_fremskridt`: afvis eller behold den gamle, hvis length(flettet) > fx 40000. |
| MINDRE | Fartkontrollen regner fra sidst godkendte position, så en elev, der har stået stille, kan teleportere. Rapporten siger "teleport afvist", men snyd.js A viser det modsatte. | snyd.js A: hele hold 0 står ved døren efter 800 ms (480–598 px). Gevinsten er kun ventetiden, og det kræver fejlfinding i IIFE-koden. | vaert `modtagPos`: brug dt = min(dt, tid siden sidste bevægelse + 0,5 s), eller loft 2 s. |
| MINDRE | B14 er ikke målbart bedre ved 30 elever: p90 for forsinkelsen er 533–777 px (2–3 s). Ved 15 er den 326–386 px (1,3–1,5 s). | mylast.js (3 kørsler). | Acceptabelt ved ≤15. |
| MINDRE (fandtes før) | Værtssiden er 909 px høj ved 1280×800, så den nederste del af gulvet er skjult på projektoren. Den var det samme ved 075ede4. | lay.js, hk_vaert_runde.png. | vaert: gulvets højde = min(bredde-forhold, 100vh − top). |
| MINDRE | Spøgelser/2. fane kan blokere døren i ≤60 s. En angriber uden fp kan holde alle, der taster koden, ude (DoS). | snyd.js D/E. | Læreren har ✕ og "Fjern frakoblede". Det er godt nok ved ≤15. |

## Bekræftet rettet (genskabt mod v3)
A1-klient (t6: intet sendes, serveren beholder 321 mønter/2 låse) · A2 (prod-by og live-holdkamp: SV, kst, startAs, __hk, D, ME, sendPos er alle undefined) · A3 (samme tekst 3× → ingen spring) · A4 (ordsalat, gentagne ord, indholdstomme sætninger og sætninger uden for emnet afvises; "Gå videre" først efter 3 forskellige forsøg) · C1 (by: gult spørgsmål, 0 mønter, intet Videre; holdkamp: S.point=0) · C2 ("Da vi, kom, gik vi." og en kæde af indledere giver 0 point) · B8 (nykamp.js: eleverne følger med v10→16 og kommer ind i runden) · B5/B6 (døren venter højst 60 s; spøgelser begrænset til 6/hold) · B2 (0/4 dele fra døren, låsen forbliver lukket) · A5/A6 (t4b: giveren nulstiller ikke, uret løber i notesbogen). Ingen JS-fejl i nogen kørsel. t4's timeout skyldes, at scriptet ikke fryser beboerne efter genindlæsning. Det er ikke en regression.

## SQL-dom: JA, må anvendes live (før v3 merges)
I hvert testet tilfælde er den bedre end den nuværende blinde overskrivning. Ingen scenarier taber mere end i dag.
- Live v2 (`origin/main:redaktionen/v2/index.html`, som rolle anon): køb i butikken (færre mønter + owned), ny lås, niveau op og ned går alle igennem.
- En tom eller ældre stilling ({} / fresh() / gammel fane med lavere point) sletter ingen låse, fund, stjerner eller ejede ting.
- Sikkerhed: SECURITY DEFINER, search_path '' og ingen dynamisk SQL. Token tjekkes (udløbet/null giver fejl). null, [], "x" og >20000 tegn afvises. Hjælpefunktionerne giver permission denied for anon. Rækken låses med for update. null i databasen og v2-stillinger fra før v3 flettes rigtigt.
- test_flet_sql.js: 405 ok.
- Ret tie-break-fundet (VIGTIG) i en opfølgning. Det blokerer ikke, for i dag er tabet totalt.

## Trafik (rb.js-mock, verificeret: levering kun til SUBSCRIBED, forsinkelse 40–500 ms, central tælling 1 + modtagere)
| | Rundestart 1 | Midt i runden: spids / gns | Rundestart 2 |
|---|---|---|---|
| 30 blandet ×3 | 59 / 73 / 65 | 69 / 73 / 77 · 28,0 | 63 / 73 / 53 |
| 30 taster ×1 | 61 | 73 · 29,8 | 57 |
| 30 værst tænkelige ×2 (alle bots går konstant som en rigtig side) | 67 / 65 | 77 / 79 · 33,5 | 63 / 67 |
| 15 blandet ×3 | 36 / 36 / 34 | 52 / 46 / 52 · 20 | 34 / 36 / 34 |

Kontrol af bygger-bottene: en rigtig elevside med piletaster sender 0,52–1,01 beskeder/s, botterne 0,27/s. Botterne er altså roligere end en konstant gående elev. I det værst tænkelige tilfælde holder værten spidsen under 80 ved at hæve posMs til 3,5–3,8 s, men margenen er 1–3, og figurerne halter 2–2,7 s. Ingen sekunder ≥ 100 nogen steder.

## Samlet dom
Klar til merge til main og spil med ≤15 elever: JA, på tre betingelser.
1. Anvend SQL'en før merge (v3's flerfane-sikring A10 bygger på den).
2. Bed eleverne scanne QR-koden (B7 beskytter ikke dem, der taster koden).
3. Ret tie-break i en opfølgning.

Ved 15 elever er spidsen 46–52 (god margen). Ved 30 elever: kun med forbehold (spids 77–79 i det værst tænkelige tilfælde, figurerne halter). Ingen KRITISKE fund tilbage.
