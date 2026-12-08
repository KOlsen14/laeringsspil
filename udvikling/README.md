# Udvikling – kildefiler til spillene

Her ligger det, der skal til for at videreudvikle spillene. Eleverne bruger aldrig denne mappe.

## stavejagten/
| Fil | Hvad |
|---|---|
| `game_template_v4.html` | Kilden til elevspillet. `__DATA__` erstattes af opgavebanken. Rediger HER, ikke i `stavejagten/index.html`. |
| `bank/*.json` | Opgavebank (720 opgaver) + vidensfiler pr. fejltype. Format: id, bane, niveau 1–3, type, opgave, svar "a / b", facit, forklaring, delregel. |
| `build.py` | `python3 build.py` → skriver `../../stavejagten/index.html` og synkroniserer baneblokken (WORLDS) ind i `vaert.html`. |
| `chkjs.sh` | `bash chkjs.sh <fil>` – syntakstjek af inline-JS. |
| `test/test_flerspiller.js` + `mock_game.js` | Playwright-test af elevspil + værtsskærm + lærerside mod en falsk Supabase. `node test/test_flerspiller.js` |
| `tools/ro2.py` | Slå ord op i Retskrivningsordbogen (search.dsn.dk) – bruges til at tjekke facit. |
| `SCHEMA.md` | Databasens tabeller, RPC'er og regler. |
| `briefs/` | Briefs til producent-, censor- og byggeagenter + rapport. |

`stavejagten/laerer.html` og `stavejagten/vaert.html` har ingen byggetrin – de redigeres direkte.
