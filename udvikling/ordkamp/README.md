# Ordkamp – udvikling

Dansk ordspil med Scrabble-regler (15×15-plade, dansk brikfordeling, 50 point for alle 7 brikker). Ingen login og ingen database.

| Fil | Hvad |
|---|---|
| `../../ordkamp/index.html` | Spillet (én HTML-fil). Solo mod computer (let/mellem/svær), 2–4 på samme computer, online 2–4 med kode. Rediger direkte – intet byggetrin. |
| `../../ordkamp/motor.js` | Regler, point, ordbog (DAWG), trækgenerator (Appel & Jacobson), computerspiller, spiltilstand. Bruges af både browser og node-test. |
| `../../ordkamp/ord.dawg` | Ordlisten (355.233 ord) pakket som DAWG – 507 kB. |
| `../../ordkamp/almindelige.dawg` | 21.843 almindelige ord (frekvensliste ∩ ordlisten). Computeren på let/mellem bruger dem. |
| `tools/hent_ro.py` | Henter alle opslag i Retskrivningsordbogen fra search.dsn.dk → `ro.json` (ca. 1½ min.). |
| `tools/byg_ordliste.py` | Bygger ordlisten (se regler nedenfor). |
| `tools/expand.py` | Udfolder Stavekontroldens hunspell-ordbog (affiksregler). |
| `tools/dawg.py`, `tools/verify_dawg.py` | Pakker ordlisten som DAWG og tjekker, at alle ord kommer ud igen. |
| `tools/rocheck.py`, `tools/rosample.py` | Stikprøver mod RO. |
| `test/test_motor.js` | `node test/test_motor.js` – regler, point, bingo, generator mod brute force, 6 selvspil (brikker bevares, pointsum stemmer). |
| `test/test_ordkamp.js` | Playwright mod `mock_supabase.js`: solo med træk-og-slip, regelbrud, byt, gem/fortsæt, helt spil til slut, lokal med skjult bakke, online i to faner, genindlæsning, smal skærm. `NODE_PATH=…/node_modules node test/test_ordkamp.js` |
| `test/test_rigtig_server.js` | Online mod den RIGTIGE Supabase Realtime (vært + gæst, 4 træk). Kør før udgivelse af ændringer i onlinedelen. |

## Ordlisten – sådan bygges den
1. Et ord er kun med, hvis **grundformen står som opslagsord i Retskrivningsordbogen** (Dansk Sprognævn). Udeladt: egennavne, forkortelser, præfikser, romertal, flerordsudtryk og ord, der kun bruges i faste udtryk (RO-klasse `kolon`), samt akronymer, hvor RO også har ordet med store bogstaver (tv/TV, amu/AMU).
2. Bøjningsformer = RO's egne former + Stavekontroldens (stavekontrolden.dk, fri licens GPL/LGPL/MPL) bøjning af præcis det opslagsord. Genitiv-s kun på navneord.
3. Kun bogstaverne a–å; 2–15 bogstaver; ord uden vokaler (fx forkortelser og lydord som "hm") er udeladt. Ord med é/ü er udeladt (der findes ingen brik).
4. Sammensatte ord, som ikke står i RO (fx "landejendom"), er IKKE med. Det er et bevidst valg: "ordet skal stå i ordbogen".

Genbyg: `python3 tools/hent_ro.py ro.json && python3 tools/byg_ordliste.py ro.json da_DK.aff da_DK.dic ordliste.txt && python3 tools/dawg.py ordliste.txt ../../ordkamp/ord.dawg` (da_DK.* fra github.com/LibreOffice/dictionaries).

## Regler i spillet
- Danske brikker (2025-sættet, 101 brikker): 1 p: E×9 A×7 N×6 R×6 · 2 p: D L O S T ×5 · 3 p: B I K ×4, F G M U V ×3 · 4 p: H J P Y Æ Ø Å ×2 · 8 p: C×2 W X Z ×1 · 2 blanke (0 p). Q findes kun som blank.
- Standard Scrabble-plade. Præmiefelter tæller kun for nye brikker. Byt kun med mindst 7 i posen. Slut: en spiller går ud (får de andres restbrikker), eller tre runder i træk uden point.
- Tid: højst 60 sek. pr. træk (`TUR_MS`). Når tiden er gået, spilles det lagte ord, hvis det er gyldigt (uden bonus), ellers passes der. Et ord på under 30 sek. (`HURTIG_MS`) giver 5 point ekstra (`HURTIG_POINT`). Computeren har intet ur og får ingen bonus. Bonussen ligger i `info.hurtig`, adskilt fra ordets point.
- Uret holder pause ved ordbogsopslag (kun solo/samme computer, pladen sløres), og på samme computer starter det først ved "Vis mine brikker". Genindlæsning giver ikke ny tid.
- Læringstip (valgfrit): efter hver af ens egne ture vises det bedste mulige træk, hvis det var bedre, med link til ordets betydning. Online kun synligt for spilleren selv; på samme computer vises det ved skiftet.
- Alle ord linker til Den Danske Ordbog (`ordnet.dk/ddo/ordbog?query=…`). Opslaget finder selv grundformen; kontrolleret i browser med husene, hjortes og hoforgan.

## Online
Kanal `ordkamp-KODE` (samme Supabase-projekt som de andre spil, kun broadcast). Værten ejer tilstanden: gæster sender `hello` og `traek {nr}`, værten udfører med motoren og sender `state {v, s}` (højere v vinder). Værten gemmer i sessionStorage, så genindlæsning fortsætter spillet. Realtime kan ændre nøglerækkefølgen i JSON – sammenlign aldrig tilstande som tekst. Værten ejer også uret: `brugt` (ms) sendes med tilstanden, så computernes ure ikke behøver at gå ens. Gæstens egen tid gælder, men højst 3 sek. fra værtens (`NETFRIST`); svarer gæsten slet ikke, sender værten turen videre efter 63 sek.
