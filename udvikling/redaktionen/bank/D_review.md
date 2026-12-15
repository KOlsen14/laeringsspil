# Censur – bank D (R9, R10)

Kilder: DSN "Komma – basisreglerne" (sept. 2025, dsn.dk): valgfrit startkomma, komma efter ledsætning, komma mellem helsætninger med bindeord, komma på begge sider af forklarende tilføjelse. lex.dk "Ribe": "Danmarks ældste, stadigt eksisterende by". VIDEN.md §7–8.
Sikkerhed: høj for kommarettelserne og Ribe-faktaen. Middel for komma mellem helsætninger uden bindeord (basisreglerne siger intet om det, og RO accepterer det formentlig). Derfor afgøres de opgaver nu af instruksen, ikke af den regel.
Validering: `python3 ../tools/valider.py godkendt_D.json` gav 60 opgaver og 0 fejl.

## Ændringer (7 rettet, 7 erstattet)
- R9-1-03 → forklaringen påstod, at sætninger uden bindeord *skal* have punktum → forklaringen bygger nu på instruksen (to sætninger).
- R9-1-10 → "Uden og skal der punktum, ikke komma" er en overpåstand → svaret uden og er forkert, fordi opgaven beder om og.
- R9-2-06 → "Del den op" gjorde svar 2 (komma foran så) forsvarligt → "Del den op i tre sætninger". Forklaringen er tilpasset.
- R9-2-09 → "Ret tegnsætningen": svar 3 (komma mellem to helsætninger uden bindeord) kan forsvares → "Del den op i to sætninger, og ret kommaerne". Forklaringen er tilpasset.
- R9-3-07 → samme problem i svar 2 → samme nye instruks.
- R9-3-10 → "Del den op": svar 2 kan forsvares → "Del den op i tre sætninger".
- R10-2-04 → "bliver det tre personer" → "kan det læses som tre personer". Ét komma er tvetydigt, ikke entydigt tre.
- R10-2-01 → "min træner, Ali og Mia": 2 eller 3 gæster (apposition eller opremsning) → erstattet af et indirekte spørgsmål med punktum ("Jeg spurgte, om han var nervøs.").
- R10-2-02 → "min kusine, Laura, og hendes hund": læses Laura som tredje gæst, hviler facit kun på konventionen om intet komma foran og → erstattet af "Hvilken kamp!" (udråb). Begejstringen i konteksten afgør svaret.
- R10-2-05 → "den nye mikrofon, en dyr model, og en billig": samme tvetydighed i læseretningen → omvendt til skriveretning. Konteksten fastlægger to mikrofoner, og kun versionen med begge kommaer passer.
- R10-3-01 → "vores kok, Bertram, og vores tekniker, Selma" kan læses som 3 personer → erstattet af "Hvem der vinder, ved vi først på fredag." (begynder med hv-ord, men er ikke et spørgsmål).
- R10-3-05 → "vores rektor, Birgit, og to elever" kan læses som 4 → erstattet af "Ved du, hvem der vandt kagekonkurrencen?" (indirekte spørgsmål inde i et direkte spørgsmål).
- R10-3-06 → "Mød vores tekniker, Signe og Aksel" er reelt tvetydig (lead) → skriveretning: konteksten siger to personer, og svaret er "Vores tekniker, Signe, og vores klipper, Aksel, står for …". Navnet står ikke sidst, så det ikke kan læses som tiltale.
- R10-3-07 → faktaen holder (lex.dk: Danmarks ældste stadigt eksisterende by). Strukturen var dog samme tvetydighed mellem opremsning og tilføjelse → skriveretning, hvor konteksten siger to byer.

## Godkendt uændret: 46 af 60
Tjekket:
- Ingen R9-svarmulighed er forkert alene pga. et manglende valgfrit startkomma. Alle forkerte svar mangler et obligatorisk komma, har forkert ordstilling, slutter med et forkert tegn eller ændrer betydningen.
- De nye opgaver med valgfrit startkomma (R10-2-01, R10-3-05) tilbyder ikke versionen uden startkomma. Forklaringen siger, at kommaet er valgfrit.
- I skriveopgaverne med tilføjelser tilbydes den korrekte version uden komma (tæt apposition, fx "min klipper Malte og Sofie") aldrig. Ellers ville der være to rigtige svar.
Bemærkning: R10 har 12 tiltale-opgaver. Erstatningerne blev derfor lagt på spørgsmål, udråb og indirekte spørgsmål for at sprede delreglerne.
