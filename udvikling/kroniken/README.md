# Krøniken – tidslinjedysten (beta)

Eget tidslinjespil om historie for voksne på samme princip som Bezzerwizzer Timeline: eget navn, eget design, egne kort og illustrationer.

- `kroniken/index.html` – hele spillet (opsætning, regler, plade, træk-og-slip, computerhold, omspil).
- `kroniken/events.js` – 167 begivenhedskort: `t` titel, `y` år (negativ = f.Kr.), `ca` omtrentligt, `k` kategori, `f` kort note, `l` faktatekst. Alle faktatekster er censureret. Tekster må kun nævne kortets eget årstal.
- `kroniken/billeder.js` – 52 egne SVG-motiver og regler for, hvilket motiv hvert kort får.
- `quizbank_reserve.js` – 240 quizspørgsmål fra første version (ikke i brug, reserve til en quiztilstand).
- `test_spil.py` – Playwright: spiller solo, 1 mod 1 og hold igennem og tester træk-og-slip.

Regler: 4 kort pr. hold pr. runde på plads 1–4 (= point). Udfordr før kortet lægges (+3) eller efter (+1), forkert −1. Byt dit kort med en modstanders ubrugte kort én gang pr. runde. Først til målet på pointringen vinder; omspil ved lighed.

Ikke bygget endnu: online på hver sin computer (genbrug sikker.js og broadcast-mønsteret fra Ordkamp/Jeopardy). Ikke testet på iPad/touch.
