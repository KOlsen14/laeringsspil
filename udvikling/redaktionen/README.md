# Tekstværkstedet (arbejdstitel `redaktionen`) – beta, single player

Elevspil: `redaktionen/index.html` (bygget). Lærerside: `redaktionen/laerer.html` (redigeres direkte).

| Fil | Hvad |
|---|---|
| `DESIGN.md`, `VIDEN.md` | Kravspec og regelgrundlag (hvorfor-kort, tekstretter, forklaringer). |
| `spil_skabelon.html` | Kilden til elevspillet. Rediger HER, ikke i `redaktionen/index.html`. |
| `motor.js` | Mellemrumsmotoren (`parse`, `grade`, `facit`), `tekstretter(tekst, bane, navne)` og trykfejl-jagt. Bruges af både spillet og testene. |
| `build.py` | `python3 build.py` → skriver `../../redaktionen/index.html`. Tager `bank/godkendt_X.json` frem for `bank/X_bank.json`; `bank/historie.json` er valgfri (mangler den, spilles banerne uden spor). Data kodes, så facit ikke står læsbart i kildeteksten. |
| `bank/` | Opgavebanker og historien (skrives af producent/censor). |
| `tools/valider.py` | Formtjek af bankfiler. |
| `test/test_motor.js` | Unit-test: hele banken (facit = rigtigt, ét påkrævet tegn fjernet = forkert, blandet startkomma = forkert, intet facit i det viste) + 47 tekstretter-sætninger. |
| `test/test_redaktionen.js` + `mock_supabase.js` | Playwright mod falsk Supabase (bygger elevversion + testversion og kører unit-testen): `node test/test_redaktionen.js`. Inkl. "doven elev"-test. |
| `test/index_test.html` | Testversion fra `python3 build.py --test` (med `?test=1`, `window.__rv`). Elevversionen bygges UDEN testkrog. |

## Efter ændringer
1. `python3 build.py` (build afviser klik/stort/afsnit-opgaver uden mindst ét påkrævet tegn)
2. `node test/test_redaktionen.js` (fra denne mappe) – skal ende med "0 FEJL"/kun ✓.

## Lærerens greb
- **Eget login og egne klasser.** Tekstværkstedet har sit eget Supabase-projekt (`tekstvaerkstedet`, https://psrhvryccxezmukmoawk.supabase.co) og deler intet med Stavejagten. Læreren opretter lærerkonto, klasser (navn + klassetrin), elever (kaldenavne + 4-cifrede koder), nulstiller koder og sletter elever/klasser på `redaktionen/laerer.html`. Eleverne får en ny klassekode til Tekstværkstedet.
- Rigtige navne gemmes kun i lærerens browser (localStorage `tekstvaerkstedet-navne-<klasse>`), aldrig på serveren.
- Fremskridt (stjerner, mønter, butik, historie) for loggede ind elever gemmes på serveren (`rv_hent_fremskridt` / `rv_gem_fremskridt`, kolonnen `students.fremskridt`) og følger eleven til en anden computer. Gæster gemmer kun i browseren.

## Åbne punkter
- **Lærerstyring af Din tur** (slå fra / kortere pr. klasse) er udskudt. Din tur er altid til for eleverne. Parameteren `dintur=fra|kort` virker kun i testversionen.
- Butik med ting, der låses op med kapitlerne.
- Facit ligger kodet i siden; en ihærdig elev kan dekode det. På sigt bør facit hentes fra serveren.

## Databasen (projekt `tekstvaerkstedet`, oprettet af lead)
- Tabeller: `classes`, `students`, `answers` (uden spil-kolonne), `rv_tekster`. RLS: læreren ser, retter og sletter kun egne klasser, elever, svar og tekster.
- RPC: `create_class(p_name, p_klassetrin)`, `teacher_add_students(p_class, p_aliases, p_pins)`, `teacher_reset_pin(p_student, p_pin)`, `student_login(p_code, p_alias, p_pin)`, `record_answer(p_token, p_qid, p_bane, p_niveau, p_correct, p_secs, p_context)` (delreglen i `p_context`), `rv_gem_tekst(p_token, p_bane, p_opgave, p_tekst, p_markeringer)`, `rv_hent_fremskridt(p_token)` → jsonb, `rv_gem_fremskridt(p_token, p_fremskridt)` (objekt, maks. 20.000 tegn).
- `test/mock_supabase.js` afviser andre parametre og kolonner – hold den i takt med databasen.
