# Stavejagten som fælles flerspiller – rapport

## Filer
- `game_template_v4.html` – kilden til elevspillet (ret her). `python3 build.py` → `index.html` (540 opgaver) og synkroniserer banerne ind i `vaert.html`.
- `index.html` – elevspillet (bygget).
- `vaert.html` – værtsskærm til projektor (ny).
- `laerer_v2.html` – lærersiden, nu med knappen "Start et spil" → `vaert.html`.
- `mock_game.js` + `test_flerspiller.js` – mock af Supabase og Playwright-test. `node test_flerspiller.js` → screenshots i `shots/`.
- `chkjs.sh <fil.html>` – udtrækker inline-script og kører `node --check`.

## Hvad virker
- Login → `game_join` → ventesiden (prøver hvert 3. sek., "Spil alene mod computeren imens" og besked, når læreren åbner) → lobby med antal/kaldenavne → alle starter samtidig, når status er `running`. Sent ind = hopper direkte ind i den rigtige runde.
- Ure regnes fra `started_at`, `spil_min`, `runde_min` og serverens `now` (offset). Bane skifter pr. runde. Arena (5 spm., 25 %) efter hver runde, finale (7 spm., 50 %, runde = antal runder) når spiltiden er brugt. Er eleven midt i noget, får hun 12 sek. til at gøre det færdigt.
- Gulvet: egne positioner via broadcast `pos` (ca. 6/sek. ved bevægelse, ellers hvert 2. sek.), andre elever med kaldenavn over hovedet, computerspillere i grå fra værtens `bots`-event. Andre runder skjules.
- Seks quests med kort + "Start": Guldjagt (8 kister inkl. stjæl/byt/drage), Kryptohack (kodeord = det rigtigt stavede ord, 15 %), Fiskeri (Frenzy), Racerløb (45 sek., streg-bonus maks +10), Tårnforsvar, Café. Fejltypen afsløres først bagefter.
- Udfordringer: mod elev via `challenge`/`challenge_reply`/`duel_done` + `game_duel_status`, Nej tak → `game_decline`, 60 sek. pause pr. par, udløber efter 17–20 sek. uden svar. Mod computer afgøres straks.
- Highscore fra serveren (computer markeret), hændelsesliste + toast når eleven selv er mål. Slutskærm med podium.
- Værtsskærm: login, klasse, 0–12 computerspillere, lobby (kode, link, kaldenavne, fjern-knap), start, runde/ure/top 10/hændelser/online, "Afslut spil". Driver computerspillernes positioner, point (`host_bot_points`, hvert 10. sek.), tyverier (40–60 sek., elev over gennemsnit, 10–15 %), `host_arena_bots` (+25 sek.), `host_settle_arena` (+75 sek., finale +90 sek. med 50 %), `host_end`. Genoptager spillet efter genindlæsning (localStorage).
- Gæst: som før, alene mod 7 computerspillere, intet sendes. Computerspillerne hedder nu "Computer-Ugle" osv. (ingen rigtige navne).

## Testet hvordan
`node test_flerspiller.js` (Playwright + mock, kørt grønt 3 gange i træk): venteside → lobby → start → positioner ud/ind (anden runde skjult) → quest via E → alle seks quests (stjæl i Guldjagt og Kryptohack, byt) → udfordring ud, ind (nej tak og tag imod), mod computer → tyveri-toast → arena runde 1 → runde 2 på Vinterskoven → finale → podium; gæst (uden `window.supabase`) med quest + lokal arena; værtsskærm lobby → start → bots-broadcast, bot-point, bot-tyveri → arena 25 % → finale 50 % + `host_end` → podium; link fra lærersiden. Ingen konsolfejl. `node --check` på alle scripts.

## Kendte svagheder
- Testet mod mock, ikke mod den rigtige server: formatet på `game_arena_result`, `events.kind`-navne og `now`/`started_at` er gættet ud fra API-beskrivelsen og håndteres bredt (tal eller ISO-tid, array eller objekt).
- Værtsskærmen skal holde åben; lukkes den, går computerspillerne i stå, og arenaer afgøres først, når den åbnes igen.
- Point gives optimistisk lokalt og rettes ved næste `game_state` (2,5 sek.).
- Linket "Til lærersiden" peger på `laerer.html` – ret hvis lærersiden hedder noget andet på GitHub.
- Arena/finale afgøres efter faste tider (75/90 sek.); langsomme elever, der ikke når at indsende, er op til serveren.
