# RAPPORT – v3 pakke 1 (BYEN) · 21.12.2026

Gren: `v3-pakke1`. Kilder: REVIEW_V3_SAMLET.md (pakke 1) og REVIEW_V3_A.md.
Status: FÆRDIG. Alle punkter A1–A11 er rettet og testet mod mocken. SQL'en er testet i en lokal Postgres 16 og er IKKE anvendt på den rigtige database.

## Rettet
| # | Rettelse | Hvor |
|---|---|---|
| A1 klient | Login henter fremskridt op til 3 gange (0,7 s og 1,4 s pause). Fejler det, sættes `S.noPush`. `pushNow` gemmer så intet, heller ikke ved log ud eller pagehide. Eleven får en tydelig besked ("Dit fremskridt kunne ikke hentes … intet bliver gemt"). Spillet prøver igen i baggrunden hvert 15. sek. Lykkes det, flettes serverens stilling ind (`flet`), og så gemmes der igen. Et udløbet login giver "Log ind igen". | spil_skabelon.html |
| A1 server | `sql/v3_flet_fremskridt.sql`: `rv_gem_fremskridt` fletter med den gemte værdi i stedet for at overskrive. SECURITY DEFINER, `search_path ''`, tokentjek og størrelsestjek er bevaret, og `null` afvises nu også. Rækken låses (`for update`). Hjælpefunktionerne er rene og kan ikke kaldes via API'et (revoke). | sql/ |
| A1 mock | Mocken fletter 1:1 som SQL'en (`fletFremskridt`). Hvert login får sit eget token, og ukendte/udløbne tokens afvises i hent, gem, record_answer og rv_gem_tekst (`__mock.udloeb()`). Fejlinjektion: `__mockSeed.fail = {rv_hent_fremskridt: n \| true}`. `rv_hent_fremskridt` giver `null` som serveren, når intet er gemt. | test/mock_supabase.js |
| A2 | Elevkoden ligger i `(function(){ "use strict"; … })()`. `window.kst`, `startAs`, `addCoins`, `S` og `SV` findes ikke længere. Testkrogen `__rv` virker stadig i testversionen, nu også med `updateGaade`, `trykfejl`, `tfFacit` og `promptBoks`. | spil_skabelon.html |
| A3 | Smeden tæller kun forsøg med ændret tekst (normaliseret mellemrum og små/store bogstaver; kommaændringer tæller). "Gå videre uden mønter" kommer efter 3 forskellige forsøg. Tjekker eleven den samme tekst igen, får eleven at vide, at sætningen ikke er ændret. Smeden er stadig påkrævet. | spil_skabelon.html |
| A4 | Smeden kræver mindst 2 indholdsord (≥ 4 bogstaver, ikke småord som siger, ved, noget) og at sætningen handler om emnet. Emnet tjekkes med `M.omEmnet` mod kvarterets nøgleord: navn, steder, ledetråde, ankomst, store tekst, Din tur + "Skyggen/sagen". Bøjninger tæller også (kamp/kampen). Ingen af delene tæller som forsøg, og beskeden foreslår kvarterets ord. | spil_skabelon.html |
| A5 | `beboerTal`: jagt-tjekket står før `"tilbud"`. Taler eleven med giveren midt i jagten, kommer der en flash, og uret nulstilles ikke. | spil_skabelon.html |
| A6 | Jagtens ur tæller også, mens en modal, notesbogen, en opgave eller butikken er åben. Afgørelsen ved 0 sek. kommer, når byen er aktiv igen. | spil_skabelon.html |
| A7 | SMEDPOS undgår felter lige over låsen/porten (\|dx\| ≤ 3, 2–8 felter over). Kun K5 flytter: (35,19) → (29,24). `verden.js` får `v.prompt` (prompt-knappens felt) og løfter navneskilte, der ligger bag knappen, op over den. | spil_skabelon.html, verden.js |
| A8 | `#smOut.scrollIntoView({block:"nearest"})` efter tjek. "Videre →" er synlig ved 1280×800 og 1366×768. | spil_skabelon.html |
| A9 | `pagehide` → `pushNow`; `visibilitychange` (skjult) gemmer straks, hvis en gemning venter. | spil_skabelon.html |
| A10 | Gemning fra flere faner løses af server-fletningen (testet). | sql/, mock |
| A11 | Trykfejl-jagt: 8 / 3 / 0 mønter (1., 2., 3.+ forsøg). | spil_skabelon.html |

### Valg, der afviger fra briefen (teknisk begrundet)
- **Mønter flettes ikke med max.** Max ville give eleven mønterne tilbage efter et køb i butikken (købet gemmes med færre mønter, og max ville vælge de gamle). Grundstillingen (mønter, niveauer, udseende, position) tages i stedet fra den stilling, der er nået længst (`point()`, som i klientens `flet`). Ved lige point vinder den nye. Låse, fund, stjerner, mærker, ejede ting osv. flettes altid (foreningsmængde/max). En tom stilling efter en fejlet hentning har derfor altid lavere point og kan ikke slette noget.

## Afhænger af pakke 2 (lead-besked 21.12)
`smedTjek` bruger `S0.pointOk` og `S0.aabneSpoergsmaal` fra pakke 2's saetning.js (c4f6a1f): `opnaaet = pointOk && !sikre.length && k.ok(S0)`. Åbne kommaspørgsmål vises som gule spørgsmål ("Smeden har et spørgsmål til dig"), og eleven får hverken mønter eller "Videre", før de er løst. Mangler felterne (ældre saetning.js i denne gren), falder koden tilbage til `pointOk = ingen sikre fejl`, så grenen virker alene. **Den fulde virkning forudsætter, at pakke 2 er merget.**
Prøve-merge med c4f6a1f (lokal, ikke pushet): ingen konflikter, test_v2 206 ok, test_motor ok. I byen giver "Viggo og Asta, fandt boldene …, fordi de ledte." nu et gult spørgsmål, 0 mønter, intet "Videre", og smeden er ikke klaret.

## Test
- `python3 build.py && python3 build.py --test`: ok (300 opgaver).
- `node test/test_motor.js`: OK – 10211 tjek.
- `node test/test_v2.js`: **206 ok, 0 fejl** (før 175). Nyt: A1 (4 scenarier: altid fejl, 2 fejl + succes, baggrundshentning, ældre fane/token), A2, A3, A4, A5, A6, A7 (placering + skilt løftes, node-test af `V.tegn`), A8, A9, A11. testen bruger nu sin egen chkjs-fil, fordi parallelle agenter overskrev `/tmp/_chk.js`. Det var basislinjens ene "fejl".
- `node test/test_flet_sql.js` (ny, kræver `RV_PSQL` mod en LOKAL Postgres): SQL og mock giver samme fletning på 402 tilfældige stillinger. t6-scenariet (321 mønter + 2 låse, tom stilling sendt) bevares, og køb på samme stade gemmes. Uden `RV_PSQL` springes den over.
- Reviewerens scripts (test/review_v3/A) har nu stier relativt til repoet og kalder `__rv.updateGaade()` (IIFE). t3: samme tekst 3× → ingen spring, og tomme sætninger afvises. t4: uret løber med notesbog, og giveren nulstiller ikke. t6: intet sendt, og serveren beholder 321/2 låse. t11: knap-bund 768/800 px. Ingen JS-fejl.
- chkjs: ok for v2/index.html og testversionen.

## Ikke testet / åbent
- SQL'en er ikke kørt på Supabase (kun lokal Postgres 16 med stub-tabeller). Den skal anvendes, før v3 går live. Den rammer også live v2 positivt.
- Den gamle v1-test `test/test_redaktionen.js` fejler allerede ved første v1-trin, fordi testversionen nu er v2. Den fejl skyldes ikke denne pakke og ses ikke på.
- Skilt-løftet (A7) er testet med en canvas-attrap og SMEDPOS. Det er ikke set med øjnene i K5 i en rigtig browser (der er ikke taget et skærmbillede af det).
- Baggrundshentningen er kun testet mod mocken (15 sek.). Rigtige netfejl (offline/online) er ikke testet.
- Konsolsnyd via localStorage-redigering er stadig muligt (accepteret i reviewet).
