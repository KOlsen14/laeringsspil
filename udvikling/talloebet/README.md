# Talløbet – udvikling (beta)

Matematik-endless-runner til 3.–5. klasse med niveau 1–7 (1.–7. klasses stof). Ingen login og ingen database endnu.

| Fil | Hvad |
|---|---|
| `../../talloebet/index.html` | Spillet (Three.js 0.160 fra jsdelivr, én HTML-fil). Rediger direkte – intet byggetrin. |
| `../../talloebet/opgaver.js` | Alt fagligt indhold: generatorer pr. niveau, temaer (4 porte pr. tema), quest-opgaver. |
| `test_opgaver.js` | `node test_opgaver.js` – 3000 porte + quest-opgaver pr. niveau: tre forskellige svar, præcis ét rigtigt, ingen negative tal før niveau 6. |
| `test/test_talloebet.js` | Playwright: solo, porte, niveau op/ned, symboler, quest, hjerter, flerspiller i to faner mod `mock_supabase.js`. Kræver `three` og `playwright` (NODE_PATH). |

## Regler i spillet
- Port rigtigt: +10 point. Forkert: 0 point + forklaring. Ingen straf for forkerte svar.
- Niveau: 4 af de sidste 5 porte rigtige → op, 1 eller færre → ned (1–7).
- 10 regnetegn → quest "Symbolkisten": 45 sek., +10 pr. rigtigt, +1 hjerte. Opgaverne vægtes efter de tegn, eleven har samlet.
- Forhindringer (stamme, sten, tønder der ruller mod én) koster hjerter. Alene: 0 hjerter = slut. Flerspiller: kort pause og nye hjerter – ingen pointtab.
- Flerspiller: Supabase Realtime broadcast + presence på kanalen `talloebet-<KODE>` (samme projekt som Stavejagten, ingen tabeller). Samme seed = samme bane; hver elev har sit eget niveau.
