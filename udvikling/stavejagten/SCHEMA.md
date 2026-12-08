# Stavejagten – Supabase-skema (reference)

Projekt `atgbqpsfecvdxnnbkjlr` (eu-central-1, "stavejagten"). URL `https://atgbqpsfecvdxnnbkjlr.supabase.co`.
Publishable key (må ligge i klienten): `sb_publishable_bL-h6Wm71eNQvtD1PavIlQ_z7U6CakZ`.
Migrationer: stavejagten_login_og_log → runder_og_hurtigere_niveau → faelles_spil → klassetrin (+ duel-default).
Fulde funktionskroppe hentes live: `select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='<navn>';`

## Princip
- Elever har ingen Supabase-konto. `student_login` giver et token (12 t) i `student_sessions`; alle elev-RPC'er tager `p_token` og er `SECURITY DEFINER` med `search_path ''`.
- Lærere er Supabase Auth-brugere; RLS lader dem kun se egne klasser/elever/svar/spil. Lærer-RPC'er tjekker `auth.uid()` / `_owns_game`.
- Rigtige navne gemmes aldrig på serveren – kun kaldenavne (navneliste ligger i lærerens localStorage).
- PIN: 4 cifre, bcrypt (`extensions.crypt`), 5 fejl → låst 5 min.
- Realtime: broadcast-kanal `stavejagten-<gameid>` til positioner/udfordringer (ingen tabel).

## Tabeller
| Tabel | Vigtige kolonner |
|---|---|
| classes | teacher_id, name, join_code (6 cifre, unik), spil_min 5–120, runde_min 2–30, klassetrin 7/8/9 |
| students | class_id, alias 2–24 (unik pr. klasse), pin_hash, safe, arena, lvl jsonb {bane:niveau}, hist jsonb {bane:[0/1…5]}, failed, locked_until |
| student_sessions | token, student_id, expires_at |
| answers | student_id, class_id, qid, bane, niveau 1–3, correct, secs, context |
| games | class_id, status lobby/running/ended, bots 0–20, spil_min, runde_min, started_at, ends_at |
| game_players | pid, game_id, student_id (null for bot), alias (unik pr. spil), is_bot, points ≥ 0 |
| game_events | game_id, kind, actor, target, amount (feed på værtsskærmen) |
| duels | id (klient-uuid), a, b (pid, a<b), a_c/a_t, b_c/b_t, settled |
| arena_results / arena_settled | (game_id, round, pid) correct+secs / afgjort resultat jsonb |

## RPC'er
**Elev** (alle med p_token): `student_login(code, alias, pin)` → token, alias, safe, arena, lvl, hist, spil_min, runde_min, klassetrin · `record_answer(qid, bane, niveau, correct, secs, context)` → {lvl, msg op/ned} (bane-whitelist i funktionen – udvid ved nye baner!) · `save_points(safe, arena)` · `game_join` (seneste lobby/running-spil < 8 t) · `game_state(game)` · `game_points(game, delta ±500, reason)` · `game_steal(game, target, pct 5–50)` · `game_swap(game, target)` (kun med en rigere) · `game_decline(game, from)` (−5 til udfordreren) · `game_duel_submit(game, duel, other, correct ≤3, secs, other_bot_correct default null)` · `game_duel_status` · `game_arena_submit(game, round, correct ≤7, secs)` · `game_arena_result(game, round)`.

**Lærer** (auth): `create_class(name)` · `teacher_add_students(class, aliases[], pins[])` · `teacher_reset_pin(student, pin)` · `host_create_game(class, bots)` (afslutter gamle spil, opretter bots "Computer-Ugle" …) · `host_state` · `host_start` (sætter started_at/ends_at → fælles ur) · `host_end` · `host_kick` · `host_bot_points` · `host_bot_steal` (5–30 %) · `host_arena_bots` · `host_settle_arena(game, round, pct)` (grupper á 4, vinder = flest rigtige, så tid; tabere afgiver pct %).

## Regler i databasen
- Niveau: sidste 5 svar pr. bane; ≥4 rigtige → op, ≤1 → ned (1–3), historik nulstilles ved skift.
- Duel: flest rigtige vinder; vinder får max(min(5, taberens point), 15 % af taberens point). Uafgjort = ingen.
- Arena: runder 25 %, finale 50 % (sendes fra værtsskærmen).
