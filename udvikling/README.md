# Udvikling – kildefiler til spillene

Her ligger det, der skal til for at videreudvikle spillene. Eleverne bruger aldrig denne mappe.

## stavejagten/
| Fil | Hvad |
|---|---|
| `game_template_v4.html` | Kilden til elevspillet. `__DATA__` erstattes af opgavebanken. Rediger HER, ikke i `stavejagten/index.html`. |
| `bank/*.json` | Opgavebank (720 opgaver) + vidensfiler pr. fejltype. Format: id, bane, niveau 1–3, type, opgave, svar "a / b", facit, forklaring, delregel. |
| `build.py` | `python3 build.py` → skriver `../../stavejagten/index.html` og synkroniserer WORLDS (baner) til `vaert.html` og TIMELINE (fælles ur) til `vaert.html` og `laerer.html`. |
| `chkjs.sh` | `bash chkjs.sh <fil>` – syntakstjek af inline-JS. |
| `test/test_flerspiller.js` + `mock_game.js` | Playwright-test af elevspil + værtsskærm + lærerside mod en falsk Supabase. `node test/test_flerspiller.js` |
| `tools/ro2.py` | Slå ord op i Retskrivningsordbogen (search.dsn.dk) – bruges til at tjekke facit. |
| `SCHEMA.md` | Databasens tabeller, RPC'er og regler. |
| `briefs/` | Briefs til producent-, censor- og byggeagenter + rapport. |

`stavejagten/laerer.html` og `stavejagten/vaert.html` har ingen byggetrin – de redigeres direkte.

## Fælles ur (TIMELINE)
Hver runde: bane i `runde_min` → arena 45 sek. for alle (finale 60 sek.) → resultat 12 sek. → næste bane. Antal runder = runde(spil_min / (runde_min + 57 sek.)).
Ingen startknap og ingen ventetid: klienten sender det, eleven nåede, når uret løber ud. Værten indsender computerspillere 8 sek. før og afgør arenaen 4 sek. efter.
Rediger tiderne ÉT sted (`game_template_v4.html`, blokken TIMELINE) og kør `build.py`.

## Lærerens opsamling
`laerer.html` → kortet "Opsamling": fokusområder (laveste % med mindst 8 svar), klassens styrker, alle fejltyper, hold til Grammatip (elever under 60 % med mindst 4 svar) og elevprofiler. Kan udskrives og hentes som CSV.
Grammatip har ingen åben adgang (API) – rapporten angiver det emne, læreren søger efter og tildeler i Grammatip (tabellen `GT`).

## Minispil
`miniGame()` (Stavefuglen) vises i lobbyen og mens eleven venter på arenaresultatet. Giver ingen point; rekord gemmes kun i browseren.

## bojet-sandhed/
Varulvespillet om bøjning. Se `bojet-sandhed/README.md`. Spillet har ingen byggetrin; rediger direkte i `../bojet-sandhed/`.

## ordtyven/
Åben 3D-by, hvor eleven flytter ord mellem sætninger, og verden følger med. Se `ordtyven/README.md`. Ingen byggetrin; rediger direkte i `../ordtyven/`.
