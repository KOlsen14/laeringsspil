# Jeopardy – udvikling

Klassisk Jeopardy på dansk: tavle med 6 kategorier × 5 felter, Daily Double (1 i første runde, 2 i Double Jeopardy), Final Jeopardy med hemmelige bud. Skrevne svar med tolerance for tastefejl.

| Fil | Hvad |
|---|---|
| `../../jeopardy/index.html` | Start, **spil alene** (solo), og **deltager**-skærmen (spiller eller hold: vælg felt, byd, buzz, skriv svar). |
| `../../jeopardy/tavle.html` | **Tavlen** til projektoren (vært): opsætning (hold/spillere, aldersgruppe, vægtning dansk/Danmark/egne, runder, finale, minuspoint, svartid), lobby med kode + QR, spillet, lærerens styring. |
| `../../jeopardy/editor.html` | **Egne kategorier**: tavlesæt gemmes i browseren, deles som link (gzip i URL'en) eller fil. |
| `../../jeopardy/motor.js` | Fælles motor: `byggSpil` (vægtning, tilfældige spor pr. niveau, Daily Doubles), `tjekSvar` (spørgeform, kendeord, ae/oe/aa, Damerau-Levenshtein 1–2, `eksakt`), bud-regler, deling. |
| `../../jeopardy/stil.css` | Fælles grafik (tavle, ledetråd, Daily Double, podier, buzzer). |
| `../../jeopardy/sikker.js` | **Genbrugelig** sikkerhed til broadcast-flerspiller: værten signerer (ECDSA), deltagerne låser værtens nøgle ved første besked og krypterer deres beskeder til værten (ECDH → AES-GCM). |
| `../../jeopardy/bank.js` | **Bygget** af `build.py` fra `bank/*.json`. Rediger aldrig direkte. |
| `bank/<dansk|danmark>_<mellemtrin|udskoling|ungdom>.json` | Spørgsmålsbanken: 12 kategorier × 10 spor (2 pr. niveau) + 4 finaler pr. fil. Format: se `briefs/producent.md`. |
| `briefs/` | Briefs til producent- og censoragenter. |
| `build.py` | `python3 build.py` – validerer (niveauer, dubletter, svar i ledetråd) og skriver bank.js. |
| `test/test_motor.js` | `node test/test_motor.js` – svartjek, vægtning, Daily Doubles, bud, egne kategorier. |
| `test/test_jeopardy.js` | Playwright mod `mock_supabase.js` og en syntetisk bank: solo (rigtigt/forkert/ret/DD/finale), tavle + 2 deltagere (vælg, buzz for tidligt, forkert → andre buzzer, rigtigt, lærer retter, DD, genindlæsning, finale), editor-link. `REAL_BANK=1` bruger den rigtige bank. |
| `test/test_bank_svar.js` | Kører automatisk i build.py: hvert facit godkendes, og intet andet svar i samme kategori godkendes ved en fejl. |
| `test/test_laek.js` | Tæller spil, hvor et svar står i en anden ledetråd på samme tavle (mål: 0 %). |
| `tools/laek.py` | `python3 tools/laek.py 13-17` – lister ledetråde, der afslører svar (til censorer). |
| `test/test_rigtig_server.js` | Tavle + 2 deltagere mod den RIGTIGE Supabase Realtime. |

## Online-protokol (ingen database)
- Kanal `jeopardy-KODE`: kun tavlen sender, SIGNERET (`{t:"sig", d: JSON-tekst, s: signatur, k: offentlige nøgler}`; d = `{t:"st", v, fase, tavle, delt, spor, dom, finale, rest …}`). Svarene sendes aldrig ud, før de afsløres. Elevskærmen låser tavlens nøgle ved første gyldige besked (gemmes i sessionStorage) og afviser alt andet.
- Kanal `jeopardy-KODE-ind`: deltagerne sender via REST, KRYPTERET til tavlen (`{id, h: elevens offentlige nøgle, iv, c}`; indhold `hello`, `ping`, `vaelg`, `bud`, `buzz`, `svar`, `fbud`, `fsvar` + stigende `seq`). Første `hello` låser elevens nøgle til id'et; alt der ikke kan dekrypteres, ignoreres. Kanalerne er offentlige, men ingen kan læse eller efterligne andre.
- Svar/bud/valg gensendes hvert 1,5 sek., indtil tilstanden viser, at de er modtaget. Deltagere pinger hvert 5. sek.; efter 15 sek. stilhed vises de som frakoblet.
- Faser: lobby → tavle → (dd) → laes → buzz → svar → vis → … → mellem → fkat → fspor → fvis → slut. Uret kører i en Web Worker på tavlen; tavlen genudsender tilstanden mindst hvert 4. sek.
- Buzz under læsning = 0,6 sek. spærretid (som på tv). Første buzz, tavlen modtager, vinder.
- Tavlen gemmer alt i sessionStorage (genindlæsning fortsætter spillet); deltagere genkendes på id i sessionStorage.

## Tavlens sammensætning
`byggSpil` vælger kategorier efter vægtningen og ét af de to spor pr. niveau. Den bygger op til 12 tavler ud fra frøet og vælger den, hvor intet svar står i en anden ledetråd i samme spil (test_laek: 0 af 900).

## Regler (som på tv)
100–500 i første runde, 200–1000 i Double Jeopardy. Rigtigt svar giver værdien og retten til at vælge; forkert koster værdien (kan slås fra). Daily Double: kun vælgeren, bud 5 til max(egne point, rundens højeste felt). Laveste score vælger først i Double Jeopardy. Final Jeopardy: kun dem over 0, bud 0 til alle egne point. Læreren kan rette enhver bedømmelse og ændre point i hånden (klik på et podie).
