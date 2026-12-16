# Producent-brief – Tekstværkstedet (opgavebank)

ROLLE: Erfaren dansklærer i udskolingen og forfatter af korte, levende tekster til 7.–8. klasse.
MÅL: Skriv 30 opgaver pr. bane (10 på niveau 1, 2 og 3) til de baner, du får tildelt.
LÆS FØRST: `../VIDEN.md` (reglerne – din eneste regelkilde) og `../DESIGN.md` (afsnittet "Opgavebank – format" og markup).
LEVERANCE: `../bank/<dit bogstav>_bank.json` (en JSON-liste). Kør `python3 ../tools/valider.py <din fil>` til 0 fejl.
Start med en hurtig ekspertorientering: søg kilder om området (dsn.dk, sproget.dk), før du skriver, og angiv kilde og sikkerhedsgrad i dit svar.

## Krav
- Teksterne er små sammenhængende uddrag (2–5 sætninger, 15–60 ord; R8: 30–90 ord), ikke løsrevne eksempelsætninger. Hver tekst har en tydelig afsender/situation, der passer til verdenen (fx sportsklubbens opslag, kampreferat, sms fra en ven, gyseruddrag, opskrift, nyhed, youtube-manus). Varier teksttyperne.
- Sproget er hverdagsnært og alderssvarende (13–14 år). Gerne humor og spænding. Ingen virkelige privatpersoner, ingen kendte nulevende personer, intet upassende.
- Originale tekster. Ingen citater fra bøger, sange, prøver eller Stavejagtens bank.
- Teksten skal være 100 % korrekt i alt andet end banens tegn (stavning, bøjning, øvrig tegnsætning).
- Hvert eneste sted, hvor et startkomma kunne stå (foran en ledsætning), skrives som `(,)` – også på baner, der ikke handler om startkomma.
- Niveau 1 = korte sætninger og de mest typiske tilfælde. Niveau 2 = flere tegn pr. tekst og lidt længere sætninger. Niveau 3 = fælder (fx *og* uden komma fordi grundled mangler, spørgsmål vs. indirekte spørgsmål, indskud på begge sider) – men stadig med ÉN entydig løsning.
- `forklaring`: ≤ 25 ord, til eleven, forklarer reglen for netop denne tekst uden at afsløre hvert enkelt sted ordret. `delregel`: kort kode, fx "hovedsætning-og", "slutkomma-da", "tiltale", "opremsning", "spørgsmål", "replik-efter", "navn-by", "afsnit-tid".
- Vælg-opgaver (R6, R9, R10): `opgave` = situationen + spørgsmålet; tre svar, præcis ét rigtigt; de forkerte er typiske elevfejl, ikke tåbelige. R6 bruger kun anførselstegn `"` og mønstrene i VIDEN.md §4.
- R1: Intet ja/nej-spørgsmål efterfulgt af en befaling eller "så" (*Har du tid? Så ring.*) – det kan også skrives som én betingelsessætning med komma og giver to rigtige løsninger. Ingen befalinger, hvor både punktum og udråbstegn er rigtigt.
- Uddybende ledsætninger (efter navne og efter bestemte navneord, der gentager noget kendt: "en ræv … Ræven, der …") har OBLIGATORISK komma foran – skriv ",", ikke "(,)". `(,)` kun foran nødvendige ledsætninger ("en pige(,) der …", "alle(,) som …"). Kan sætningen læses begge veje, så omskriv den.
- Ingen gentagelse af samme tekstidé eller samme nøglesætning i banen.

## Når du er færdig
Svar med: filsti, antal opgaver, valideringsresultat og max 3 linjer om tvivlstilfælde, du har undgået.
