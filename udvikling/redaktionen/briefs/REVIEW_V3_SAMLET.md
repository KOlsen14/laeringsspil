# REVIEW V3 – samlet rettelsesliste (21.12.2026)

Kilder: REVIEW_V3_A.md (byen), REVIEW_V3_B.md (holdkamp), REVIEW_V3_C.md (fagligt). Reviewernes scripts: test/review_v3/A, test/review_v3/B, test/blind_c.
Kims beslutning 21.12: Sætningssmeden er påkrævet med "gå videre" efter 3 forsøg.

## Pakke 1 – BYEN (spil_skabelon.html, verden.js, server)
| # | Alvor | Rettelse |
|---|---|---|
| A1 | KRITISK (rammer også live v2) | Fremskridt overskrives med tom stilling, hvis hentning fejler ved login. Bekræftet på serveren: `rv_gem_fremskridt` overskriver blindt. Klient: spær gemning (`S.noPush`), til en hentning er lykkedes, og prøv igen. Server: flet (max mønter, foreningsmængde af låse/fremskridt) i stedet for at overskrive. |
| A2 | VIGTIG | Konsolsnyd: koden står i en blok `{ "use strict"; … }`, så alle funktioner er globale. Pak koden ind i en IIFE, og test, at `typeof window.kst === "undefined"`. |
| A3 | VIGTIG | Smeden: tæl kun forsøg med ændret tekst (3 forskellige forsøg før "gå videre"). |
| A4 | VIGTIG | Smeden: kræv emne (`M.omEmnet` med kvarterets nøgleord) og mindst 2 indholdsord. |
| A5–A11 | MINDRE | Jagten nulstilles via quest-giver, og uret står stille i modaler. Skilt i K5 dækket (flyt SMEDPOS). Smedens resultat under skærmkanten (scrollIntoView). `pagehide` → pushNow. Trykfejl-jagt: 0 mønter efter 2. forsøg. Gemning fra flere faner (løses af A1-fletningen). |

## Pakke 2 – FAGLIGT (saetning.js, bank, motor.js, historie.json)
| # | Alvor | Rettelse |
|---|---|---|
| C1 | VIGTIG | Ingen stjerner, mønter eller smedje-point, så længe et kommaspørgsmål står åbent (både by og holdkamp; B3). Komma foran men/og efter en at-ledsætning bliver en sikker fejl. |
| C2 | VIGTIG | Snyd med afbrudte ledsætninger og komma mellem grundled og udsagnsled: en ledsætning tæller kun med indhold efter udsagnsleddet, og et komma mellem grundled og udsagnsled giver et spørgsmål og 0 point. |
| C3 | VIGTIG | "H.C." deler sætningen og giver en falsk fejl. Forbogstav + punktum må aldrig dele sætningen. |
| C4 | VIGTIG | Banken mod gul-reglen: R1-1-05 og R1-2-08 (forklaring), R6-2-01 og R6-3-04 (distraktor → sikker fejl). |
| C5 | MINDRE | Forklaringer i R9 ("opgaven beder om N sætninger"), "og" efter tiltale, bynavne med lille bogstav, "Lige da …" og teksterne `overfl-som`/`overfl-og`. Neutralt spørgsmål om anførselstegn i motor.js l. 352. Historie S5-3 "…, at det var sjovt". |

## Pakke 3 – HOLDKAMP (holdkamp_vaert.html, holdkamp_elev.html, holdkamp_gulv.js)
| # | Alvor | Rettelse |
|---|---|---|
| B8 | KRITISK | "Ny kamp med samme hold": `nyH()` sætter `v:0`, så eleverne afviser tilstanden. Fix: `nyt.v = gamle.v + 1`, plus en test. |
| B13 | KRITISK ved 30 | Spids på 103–125/s ved start af runde 2. Fix: ingen gang på gammel `D.P`, spred spredP over 5 s, tilstandsbudget 16 → 10 med interpolation, klik-sti i én besked, ingen `sendHold` ved løst del/kode, token-bucket på 30/s for værten. Mål: spids < 80. |
| B5 | VIGTIG | Døren kræver også "spøgelser" (2. fane, AFK). Fix: tæl kun elever med livstegn inden for 60 s, eller kræv max(2, online−1). |
| B6 | VIGTIG | Falske elever midt i runden: ratebegrænsning, loft på ~6 pr. hold, knap til at fjerne. |
| B7 | VIGTIG | Falsk vært (TOFU): fingeraftryk af nøglen i link/QR (`#fp=`). |
| B14 | VIGTIG | Forsinkede figurer (p90 2,7 s ved 30): send stop med det samme, og lad kodebeskeden bære position med fartkontrol. |
| B4, B1/2, B9/10/19, B15, B12/16/17/18 | MINDRE | Fartkontrol + IIFE. Elimineringslåse kræver 4/4 dele. Rundestart kræver `D.P.runde === st.runde`. Navne spredes ved døren. Øvrige småting, se REVIEW_V3_B.md. |

## Rækkefølge
Pakke 1, 2 og 3 rører forskellige filer og kan bygges parallelt i hver sin worktree. Efter merge: fuld testkørsel, nyt review af rettelserne (separat reviewer), mål trafikken igen, og merge derefter til main.
