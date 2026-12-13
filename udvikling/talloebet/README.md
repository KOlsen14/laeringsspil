# Talløbet – udvikling (beta)

Matematik-løbespil til 2.–5. klasse: BANER fra A til B (2-3 min, ét emne pr. bane) + frit løb + flerspiller. Niveauerne er kalibreret til HOVEDREGNING på ca. 5 sek. mens man løber – et trin under skriftlig regning (Fælles Mål: tocifret plus/minus efter 2. kl., alle fire regningsarter efter 6. kl.). Ingen login og ingen database.

| Fil | Hvad |
|---|---|
| `../../talloebet/index.html` | Spillet (Three.js 0.160 fra jsdelivr, én HTML-fil). Rediger direkte – intet byggetrin. |
| `../../talloebet/vaert.html` | Lærerskærm til klassespil: kode på tavlen, live-stilling, podie, klassens opsamling pr. emne, CSV. Ur i Web Worker. |
| `../../talloebet/opgaver.js` | Alt fagligt indhold: generatorer pr. niveau, temaer (4 porte pr. tema), quest-opgaver. |
| `test_opgaver.js` | `node test_opgaver.js` – 3000 porte + quest-opgaver pr. niveau: tre forskellige svar, præcis ét rigtigt, ingen negative tal før niveau 6. |
| `test/test_rigtig_server.js` | Kører protokollen mod den RIGTIGE Supabase (hello/roster/start/sc/fin/board). Kør før hver udgivelse, der ændrer flerspillerdelen. |
| `test/test_talloebet.js` | Playwright: solo, porte, niveau op/ned, symboler, quest, hjerter, flerspiller i to faner mod `mock_supabase.js`. Kræver `three` og `playwright` (NODE_PATH). |

## Baner, mønter og butik (dec. 2026, efter test med 9-årige)
- Eleven vælger klassetrin (2.–5.). Hvert klassetrin har 10 baner i `opgaver.js → KLASSER` med ét bestemt emne og én verden pr. bane.
  Kalibreret ét trin under klassetrinnets skriftlige niveau (fx 3. klasse: tiervenner, plus/minus til 20, dobbelt/halvt, tiere og enere, 2-5-10-tabellen).
- En bane = 12 porte + mål (ca. 2½ min). Stjerner: i mål = ⭐, 9 rigtige = ⭐⭐, 11 rigtige = ⭐⭐⭐. En stjerne låser næste bane op.
  Har man samlet 10 regnetegn ved målet, åbner »Målkisten« (30 sek. + tænketid) med banens egne regnestykker.
- Fart: bane 5,0 → 5,8; frit løb/flerspiller 5,4 → højst 7,0 (`SPEED`). Frit løb og flerspiller holder sig inden for `OPG.lvRange(klassetrin)` og starter i den lette ende.
- Point = mønter (gemmes i browseren under `talloebet`). Butik: Springfjedre (hop), Ekstra hjerte, Regnebriller (H: et forkert svar bliver gråt), Tænketid (langsommere foran porte, mere questtid) + 6 udseender.
  Evner virker kun i baner og frit løb – i spil med kode tæller kun udseendet (`U()`), så konkurrencen er retfærdig.
- Verdener (`WORLDS`): Junglen (stammer, sten), Stranden (rullende tønder, palmer), Sneen (snebolde, glat is), Ruinerne (huller at hoppe over, søjler at gå udenom), Skumringen (lidt af det hele, lygter).

## Regler i spillet
- Port rigtigt: +10 point. Forkert: 0 point + forklaring. Ingen straf for forkerte svar.
- Frit løb/flerspiller: 4 af de sidste 5 porte rigtige → op, 1 eller færre → ned (inden for klassetrinnet). I en bane er sværheden fast.
- 10 regnetegn → quest "Symbolkisten": 45 sek., +10 pr. rigtigt, +1 hjerte. Opgaverne vægtes efter de tegn, eleven har samlet.
- Forhindringer (stamme, sten, tønder der ruller mod én) koster hjerter. Alene: 0 hjerter = slut. Flerspiller: kort pause og nye hjerter – ingen pointtab.
- Flerspiller (samme Supabase-projekt som Stavejagten, kun broadcast, ingen tabeller). Samme seed = samme bane; hver elev har sit eget niveau.
  - `talloebet-KODE`: værten sender roster/start/board/end. I gruppe (elev er vært, højst 8) sender alle også `pos` → spøgelsesløbere.
  - `talloebet-KODE-ind`: kun værten lytter. Eleverne sender hello/sc/fin via REST uden at abonnere, så 30 elever ikke får hinandens beskeder (kvote: ca. 15 beskeder/sek. for en hel klasse).
  - Klasse: vaert.html er vært. Sene elever hopper ind med resten af tiden. »Nyt løb med samme kode« starter elever på resultatskærmen igen.
