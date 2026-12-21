# RAPPORT – v3 PAKKE 2 (fagligt) · 21.12.2026
Gren `v3-pakke2` (worktree /home/claude/wt2). Filer: saetning.js, motor.js, bank/godkendt_A/C/D.json, bank/historie.json, test/test_saetning.js, test/blind_c/. Status: FÆRDIG.

## Rettet
| # | Rettelse |
|---|---|
| C1 | saetning.js giver nye felter pr. sætning: `pointOk`, `aabneSpoergsmaal`, `pointHvisRigtigt`, `stjernerHvisRigtigt`. Står et spørgsmål åbent (kommaspørgsmål, komma mellem grundled og udsagnsled, opremsning, bynavn med lille bogstav, mangler hovedsætning, tom ledsætning), er `point = 0`, `stjerner = 0` og `pointOk = false`. Det gule "punktum-mulighed" spærrer ikke (Kims regel). Manglende komma foran *men* efter en at-ledsætning (med nyt grundled) er nu en sikker fejl. *og* er stadig et spørgsmål (to læsninger, ikke entydigt i DSN) – men spærrer nu for point. |
| C2 | En ledsætning uden udsagnsled ("da vi,") eller med et hjælpeverbum/er uden indhold ("som er,", "at det er,") tæller ikke i belønningen og giver spørgsmålet "virker ufærdig". Komma mellem grundled og udsagnsled uden indskud ("fordi han, kommer") → spørgsmål og 0 point. Apposition/indskud ("Min ven, Emil, bor …") er undtaget. |
| C3 | Forbogstav + punktum (H.C., A.P.) deler aldrig sætningen – både i saetning.js og motor.js' sætningstæller. |
| C4 | R1-1-05 og R1-2-08: "Her slutter en hel tanke. Sæt punktum – så bliver det tydeligst." R6-2-01 og R6-3-04: distraktoren har nu lille bogstav efter punktum i replikken (sikker fejl), forklaringerne nævner stort bogstav. |
| C5 | R9-1-09/2-06/2-09/3-07/3-10: "Opgaven beder om N sætninger – derfor punktum." "og" efter tiltale ("Læg dig ned, lillebror, og …") giver ikke længere spørgsmål. Liste over danske byer/lande → spørgsmål "Er 'vejle' navnet på en by …?". "Lige da …" = ledsætning først (LS+HS, 2★). Teksterne overfl-som og overfl-og rettet. motor.js: anførselstegn-spørgsmålet er neutralt ("Kommaet må gerne stå uden for …"). historie S5-3: "Hun syntes, at det var sjovt …". |
| Ekstra | Spørgsmål ved svarord og tiltale uden komma ("Ja jeg kommer", "Mor kan du hente mig?"). "Det ved jeg ikke" giver ikke længere falsk "ledsætning uden indleder". |

## Test
- `node test/test_saetning.js` BESTÅET: 233 sætninger, 0 falske sikre fejl, 95/95 fanget, struktur 100 %, 0 unødige spørgsmål.
- Ny fast regression i samme test + `node test/blind_c/run_blind.js` (exit-kode): 127 korrekte (40 blind + 69 stress + 18 nye) → 0 falske "forkert", 0 forkerte opdelinger, 0 spærrende spørgsmål. Blindfejl fanget 43/45 (før 41/45; sikre 27). 14/14 snydesætninger giver 0 point. C1 7/7.
- `node test/test_motor.js`: OK – 10211 tjek. `python3 build.py --test` og `tools/valider.py` på A/C/D: 0 fejl. test_holdkamp/test_v2 ok. (test_redaktionen.js fejler i en browser-test i v2 – også før mine ændringer.)
- Stadig misset (spørgsmål ikke stillet): opremsning af almindelige navneord ("æbler pærer og bananer"), slutkomma efter indskud når startkommaet også mangler (sætningen får dog allerede en sikker fejl).

## Til pakke 1 og 3 (API)
- Byen (spil_skabelon.html smedTjek): `opnaaet = S0.pointOk && k.ok(S0)` – i dag giver byen stadig mønter/krav, når `sikre` er tom, selvom et spørgsmål står åbent. Vis `S0.aabneSpoergsmaal` som gule punkter og bed eleven rette og trykke igen. "Gå videre" efter 3 forsøg uændret.
- Holdkampen: bruger `S.point`, som nu automatisk er 0 ved åbne spørgsmål. Flash-teksten bruger `S.stjerner` (også 0). Ingen ændring nødvendig, men `pointOk` kan bruges i elevvisningen.
- Hvis man vil have en "Tjekket – det er rigtigt"-knap: brug `pointHvisRigtigt`/`stjernerHvisRigtigt`.
