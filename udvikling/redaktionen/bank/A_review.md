# Censur – bank A (R1, R2, R3)

Kilder: DSN "Komma – basisreglerne" (sept. 2025, dsn.dk), RO 5. udg. og VIDEN.md. Sikkerhed: høj for kommarettelserne, middel for ?/!-tvivl (udråbstegn efter en befaling kan sættes, men skal ikke).
Validering: `python3 ../tools/valider.py godkendt_A.json` gav 0 fejl.

## Ændringer (12 rettet, 0 erstattet)
- R1-2-07 → "Skynd jer nu." giver to rigtige svar (punktum eller udråbstegn) → erstattet af "Vi venter ved indgangen."
- R1-3-04 → "Kom nu snart tilbage." giver to rigtige svar (punktum eller udråbstegn) → "Forhåbentlig kommer du snart tilbage."
- R1-2-10 → "Måske er du klubbens næste mester?" har udsagnsordstilling, så punktum er lige så rigtigt → "Bliver du klubbens næste mester?" Forklaringen er tilpasset.
- R1-3-10 → "holdes på klubhuset" er uidiomatisk → "i klubhuset".
- R2-2-09 → "Holdet … men de spiser" har forkert henvisning (holdet = det) → "men spillerne spiser".
- R2-2-01 → forklaringen "og eller men" er uklar → "bindeordet og eller men".
- R2-2-07 → forklaringen "Men og og" er uklar → "Begge bindeord …".
- R2-2-10 → forklaringen "Og, men og så" er uklar → "Tre bindeord …".
- R2-3-04 → forklaringen "og og men" er uklar → omskrevet.
- R2-3-10 → forklaringen "så og eller" er uklar → omskrevet.
- R3-1-07 → tiderne passer ikke sammen ("fik … kommer") → "har fået … kommer".
- R3-2-08 → rådet om at lade en pindsvinunge være, til moren kommer tilbage, er fagligt tvivlsomt → ændret til en fugleunge, hvor forældrene kommer tilbage. Det er standardrådet. Kommamønstret er det samme.

## Runde 2 (R1-menuen har også komma)
- R1-2-02 → erstattet. "Har jeres barn brug for et lift? Så skriv …" kunne også skrives som én betingelsessætning med komma → nyt spørgsmål: "Hvem kan køre nogle af børnene? Skriv til mig …"
- R1-3-09 → erstattet. "Har du tid …? Så hør nærmere …" havde samme problem → "Hvem melder sig først? Tilmeldingen foregår i kiosken."
- R1-2-09 → rettet. "Vil du hjælpe til? Kontakt Henrik …" kunne læses som "Vil du hjælpe til, kontakt …" → "Hvem vil hjælpe til? Skriv dig på listen på opslagstavlen."
- Resten af R1 er tjekket for et ja/nej-spørgsmål, der efterfølges af en sætning, som kunne indgå i en betingelsessætning: ingen tilfælde. Spørgsmålene i R1-1-09, R1-2-05, R1-3-04 og R1-3-05 efterfølges af en sætning med grundleddet først, så de kan ikke smelte sammen.

## I alt: 13 rettet, 2 erstattet, 75 godkendt uændret af 90
Tjekket for: ingen manglende `(,)`, intet forkert komma, ingen ledsætninger i R1 og ingen sætningsknuder. De indskudte ledsætninger og den indlejrede hv-ledsætning (R3-3-04) er markeret korrekt.
