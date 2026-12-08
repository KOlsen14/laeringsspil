# Byggeopgave: Stavejagten som fælles flerspiller (Kahoot-lobby + Blooket-quests)

Du bygger videre på et fungerende spil. Alt UI-tekst på dansk, rettet til 8. klasse. Læreren (Kim) er ikke programmør.

## Filer
- Nuværende elevspil (kilde): `/home/claude/stavespil/game_template_v4.html` – én HTML-fil med `__DATA__` som pladsholder for opgavebanken. Bygges til `/home/claude/stavespil/index.html` med `build.py` (findes ikke endnu – lav den: læs `A_v2.json…D_v2.json`, indsæt som i den eksisterende `index.html`, og pak i fuld `<!doctype html>`-skal; se toppen af nuværende `/home/claude/stavespil/index.html`).
- Nuværende lærerside: `/home/claude/stavespil/laerer_v2.html` (login, klasser, kaldenavne, oversigt, spiltid/runde).
- Ny side: `/home/claude/stavespil/vaert.html` (lærerens værtsskærm).
- Supabase: URL `https://atgbqpsfecvdxnnbkjlr.supabase.co`, nøgle `sb_publishable_bL-h6Wm71eNQvtD1PavIlQ_z7U6CakZ`, supabase-js UMD `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js`.
- Behold ALT eksisterende: login med klassekode/kaldenavn/kode, gæstetilstand (lokalt, med computerspillere som i dag), record_answer-logning, niveaureglen (4 af 5 op, ≤1 af 5 ned, ny fejltype starter på gennemsnitsniveau), fire baner, dystmestre i "højt græs", mønter, finale, slutskærm, lærervisning.

## Server-API (findes og er testet – RPC via `sb.rpc(navn, args)`)
Elev (token fra `student_login`):
- `game_join({p_token})` → `{game: {id,status,spil_min,runde_min,started_at,ends_at,bots}|null, pid, now}`. Kaldes efter login. `game:null` = intet spil åbent → vis "Venter på at din lærer åbner et spil" og prøv igen hvert 3. sek. (eller tilbyd "Spil som gæst").
- `game_state({p_token,p_game})` → `{game, now, players:[{pid,alias,bot,points}] (sorteret), events:[{id,kind,actor,target,amount}]}`. Poll hvert 2.-3. sek. `now` er serverens tid: brug den til at beregne ur-offset.
- `game_points({p_token,p_game,p_delta,p_reason})` → nye point (egne point; delta -500..500).
- `game_steal({p_token,p_game,p_target,p_pct})` → beløb (5-50 %).
- `game_swap({p_token,p_game,p_target})` → kun hvis målet har FLERE point end eleven; ellers fejl.
- `game_decline({p_token,p_game,p_from})` → nej tak: 5 point til udfordreren.
- `game_duel_submit({p_token,p_game,p_duel,p_other,p_correct,p_secs,p_other_bot_correct})` → `{settled, winner, amount}`. p_duel = samme uuid hos begge (udfordreren laver den). Mod computer: send `p_other_bot_correct` (simuleret 0-3), så afgøres med det samme. Vinder tager 15 % af taberens point.
- `game_duel_status({p_token,p_game,p_duel})` → `{settled,a,b,a_c,b_c}` (poll indtil afgjort).
- `game_arena_submit({p_token,p_game,p_round,p_correct,p_secs})` og `game_arena_result({p_token,p_game,p_round})` → resultat-JSON eller null (poll).
Lærer (logget ind med sb.auth):
- `host_create_game({p_class,p_bots})` → state (lobby; computerspillere "Computer-Ugle" osv. oprettes).
- `host_state({p_game})`, `host_start({p_game})` (status running, started_at=now, ends_at=now+spil_min), `host_end({p_game})`, `host_kick({p_game,p_pid})`.
- `host_bot_points({p_game,p_pid,p_delta})`, `host_bot_steal({p_game,p_bot,p_target,p_pct})`, `host_arena_bots({p_game,p_round,p_pids,p_correct})`, `host_settle_arena({p_game,p_round,p_pct})` → `[{winner,pot,members:[{pid,alias,bot,correct,secs,lost}]}]` (idempotent).
- Læreren kan også læse `games` (select) for sine klasser.

## Spilforløb (fælles)
1. Lærer åbner `vaert.html` (samme login som lærersiden), vælger klasse, antal computerspillere (0-12, standard 6) og trykker "Åbn lobby". Skærmen viser stort: klassekode, link `kolsen14.github.io/laeringsspil/stavejagten`, og listen over elever der er kommet ind (kaldenavne), samt "Start spil".
2. Elever logger ind → `game_join` → lobby-skærm "Du er inde! Venter på at læreren starter" + antal spillere. Når `game.status` bliver `running`, starter spillet for alle samtidig.
3. Ur: alle ure beregnes ud fra `started_at`, `spil_min`, `runde_min` og serverens tid (offset). Runde r = floor(elapsed / runde) + 1; banen skifter efter runde (samme rækkefølge for alle). Når en runde slutter: alle får arenaen (5 spørgsmål, fejltype = elevens svageste, eget niveau), indsender `game_arena_submit`, og venter på `game_arena_result`. Værten kalder `host_arena_bots` (simulerede resultater for computerspillere ~25 sek. inde i arenaen) og `host_settle_arena(p_pct=25)` 75 sek. efter rundens slutning. Sidste runde (når spiltiden er brugt) = FINALE: 7 spørgsmål, p_pct=50, derefter slutskærm og podium; værten kalder `host_end`.
4. Gulvet: alle elever og computerspillere ses på samme gulv. Positioner sendes via Supabase Realtime broadcast på kanalen `stavejagten-<gameid>` (event `pos`, payload `{pid,x,y,r}` ca. 6 gange i sek., kun når man bevæger sig + hvert 2. sek. ellers). Værten sender computerspillernes positioner (`bots`-event med liste). Andre spillere tegnes med kaldenavn over hovedet; computerspillere med deres navn ("Computer-Ugle") og en anden farve. Spillere på en anden runde/bane tegnes ikke.
5. Highscore i siden: alle spillere fra `game_state` med kaldenavn, computer markeret. Hændelsesliste ("Stormræv-42 stjal 40 point fra Lynugle-17") vises kort som toast når eleven selv er mål.

## Blooket-quests (tilfældig quest pr. ?-klods)
Når eleven åbner en ?-klods: vis et kort med questens navn + én sætning, der forklarer den, og knappen "Start". Fejltypen er stadig skjult/tilfældig som i dag. Seks quests:
- **Guldjagt** (Gold Quest): 3 spørgsmål. Hvert rigtigt svar → vælg 1 af 3 skjulte kister: +10, +20, +40, dobbelt op (max +100), "Stjæl 25 %" (vælg spiller fra liste), "Byt" (kun med en der har flere point), "Drage −20 %", "Tom kiste". Vægt de gode lidt højere.
- **Kryptohack** (Crypto Hack): 3 spørgsmål giver 10 hver; derefter må eleven forsøge et hack: vælg spiller, gæt hans "kodeord" blandt 3 ord (et af dem er rigtigt stavet ord fra banken, de andre er fejlstavede → eleven skal vælge det rigtigt stavede). Rigtigt = stjæl 15 %.
- **Fiskeri** (Fishing Frenzy): 4 spørgsmål. Rigtigt = fang en fisk med tilfældig vægt 5-40 point; 15 % chance for "Frenzy" der fordobler næste fangst.
- **Racerløb**: 45 sekunder, så mange spørgsmål du kan. 8 point pr. rigtigt + 2 pr. svar i streg.
- **Tårnforsvar** (Tower Defense, simpel): 4 spørgsmål; hvert rigtigt = et tårn. Bølge kommer: point = tårne × 15; færre end 2 tårne = mist 10.
- **Café**: 4 kunder; hvert rigtigt svar serverer en ret (+10); 3 i træk giver drikkepenge +20.
Alle point sendes med `game_points` (gæst: lokalt). Stjæl/byt: vælg mål fra spillerlisten (kaldenavn + point; computer markeret).

## Udfordringer på gulvet
- E ved en anden spiller (elev eller computer): udfordring med 3 spørgsmål i samme fejltype. Mod elev: send broadcast `challenge` {duel, from, to, bane}; modtageren får "Tag imod / Nej tak (−5 point)". Svar sendes som broadcast `challenge_reply`. Begge spiller, indsender `game_duel_submit`; den der får `settled:false` poller `game_duel_status`/venter på broadcast `duel_done`. Vis resultatet med navne. Samme par: 60 sek. pause. Mod computer: afgøres med det samme (simulér 0-3 rigtige ud fra computerens dygtighed).
- Computerspillere (styret af værten) udfordrer ikke eleverne direkte i første omgang, men stjæler af og til (host_bot_steal, ca. hvert 40.-60. sek. fra en tilfældig elev over gennemsnittet, 10-15 %) og får point (host_bot_points) så de ligger med i feltet.

## Værtsskærmen (vaert.html) under spil
Stor visning til projektor: runde + bane, runde-ur, finale-ur, top-10 highscore (kaldenavne, computer markeret), hændelsesfeed, antal elever online. Knapper: "Afslut spil". Den driver computerspillerne (positioner, point, tyverier, arenaresultater) og kalder `host_settle_arena`. Den må gerne vise "Hold denne side åben under spillet".
Link til vaert.html fra lærersiden ("Start et spil").

## Krav og test
- Gæst-tilstand skal virke helt uden server som i dag (alene mod computer).
- Ingen rigtige navne nogen steder i spillet; kun kaldenavne.
- Hold kode i de samme filer (én HTML pr. side). Tjek syntaks med `node --check` på det udtrukne script.
- Test: skriv et Playwright-script (Playwright er installeret: `require('playwright')`) der med mockede `window.supabase` (se mønstret i `/home/claude/stavespil/mock_sb_example.js`, kopier idéen) kører: lobby → start → quest af hver type → stjæl → arena → finale, for elevspillet; og værtsskærmen med mock. Ingen konsolfejl. Tag screenshots til `/home/claude/stavespil/shots/`.
- Rør ikke GitHub-repoet og ikke Supabase-databasen. Lever filerne i `/home/claude/stavespil/` og en kort `RAPPORT.md` (hvad virker, hvad er testet hvordan, kendte svagheder).
