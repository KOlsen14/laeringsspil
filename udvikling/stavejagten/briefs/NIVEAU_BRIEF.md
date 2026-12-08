# Niveau-brief – kalibrering til udskolingen (8. klasse)

ROLLE: Dansklærer i udskolingen og FP9-censor i retskrivning. Du skal kalibrere opgavernes sværhed til 8. klasse.

PROBLEM: Opgaverne er skrevet uden systematisk tjek af klassetrin. Mange niveau 1-opgaver er formentlig indskolingsniveau (fx kop/kopp, fisk/fesk, hjem/jem), hvilket er for let for 8. klasse.

KALIBRERING (orienter dig først kort i kilder: FP9 Retskrivning-opgaver i prøvebanken/emu.dk/uvm.dk, Hogrefes ST8-niveau, Dansk Sprognævns "Sådan staver vi" om hvilke ord 9.-klasseelever fejlstaver):
- Niveau 1: ord en gennemsnitlig 8.-klasseelev kender og bruger, men som stadig ofte fejlstaves (fx dejlig, interessant, selvfølgelig, nogle, lægger, desværre, spændende). IKKE indskolingsord.
- Niveau 2: typisk FP9-retskrivningsniveau: bøjningsformer, mindre hyppige ord, sammensætninger, fagord fra skolen.
- Niveau 3: svære, lavfrekvente ord og fremmedord, som kun de dygtigste mestrer (fx konkurrence, diskussion, accept, bureaukrati, entusiasme).
- Sætningerne skal have udskolingsindhold (skole, fritid, samfund, medier, sport) og ikke være babyagtige.

OPGAVE:
1. Læs `<gruppe>_bank_godkendt.json` i /home/claude/stavespil/. Læs også pilotopgaverne for dine baner i arket (mcp__Claude_Docs__read via ToolSearch "select:mcp__Claude_Docs__read"; read(ref={"object":"node","id":"fc0c68a5-9f38"}, container={"kind":"project","id":"62bccaf7-1792-4f2f-85a0-705313a30c2b"}, engine="workbook", payload={"kind":"readCells","sheet":"Opgavebank","range":"A1:I541"}) – pilot = id'er -01 til -15 i F2, F5, F12, SPR). SKRIV ALDRIG i arket.
2. Vurdér hver opgave: passer niveauet? Er den under 6.-klasseniveau? 
3. Erstat opgaver under 6.-klasseniveau med nye opgaver i samme bane og delregel på det rigtige niveau. Flyt opgaver, der står på forkert niveau. Hver bane skal ende med 10/10/10 (baner med pilot: pilotens 15 + de nye 15 = 30 i alt, også 10/10/10). Behold id-format (F2-01 … F2-30); pilot-id'er beholdes for pilotopgaver.
4. Alle kvalitetskrav fra FAELLES_BRIEF.md og CENSOR_BRIEF.md gælder stadig. Slå ALLE nye facit og forkerte svarmuligheder op i Retskrivningsordbogen med /home/claude/stavespil/tools/ro2.py (opslagsord) – bøjningsformer kontrolleres i opslagets bøjningsfelt. Ingen dubletter af ord inden for en bane.
5. Output: `<gruppe>_v2.json` (samme format som bank_godkendt, inkl. pilotopgaverne for dine baner) og `<gruppe>_niveau.md` (pr. bane: antal for lette før, antal erstattet, antal flyttet; 3 eksempler før→efter). Validér JSON og tæl 10/10/10.
SVAR lead: filstier, tal pr. bane, max 4 linjer.
