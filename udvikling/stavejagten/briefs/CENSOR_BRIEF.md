# Censor-brief – Stavespil ST8

ROLLE: Erfaren dansklærer og FP9-censor i retskrivning. Du har IKKE lavet opgaverne.
INPUT: `<gruppe>_bank.json` og `<gruppe>_viden.json` i /home/claude/stavespil/ samt FAELLES_BRIEF.md (kvalitetskravene).

TJEK HVER OPGAVE:
1. Facit korrekt stavet efter Retskrivningsordbogen. Slå tvivl op (WebSearch/WebFetch på dsn.dk, ordnet.dk/ro).
2. Ingen forkert svarmulighed er et andet gyldigt ord, der også passer i sætningen.
3. Præcis ét rigtigt svar. "Find fejlen": præcis ÉN fejl i sætningen, og ingen andre fejl (også tegnsætning/ordvalg).
4. Opgaven træner banens fejltype (ikke en anden ST-fejltype).
5. Forklaringen er sand, ≤ 20 ord, forståelig for en 14-årig.
6. Niveau passer (1 let, 3 svær). Ingen dubletter af ord inden for banen.
TJEK VIDEN-FILEN: regler sande, kilder relevante, sikkerhed ærlig.

RET SELV i en kopi: skriv den rettede bank til `<gruppe>_bank_godkendt.json` (samme format). Opgaver der ikke kan reddes: erstat dem med en ny, korrekt opgave (samme id, bane, niveau). Ret også viden-filen til `<gruppe>_viden_godkendt.json`.
Skriv `<gruppe>_review.md`: én linje pr. ændring (id → problem → rettelse) + antal godkendt uændret.
Validér JSON. Svar lead med: filstier, antal rettede/erstattede, max 3 linjer om mønstre i fejlene.
