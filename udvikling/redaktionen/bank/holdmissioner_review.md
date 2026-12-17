# Censur – holdmissioner.json (48 dele, 12 låse) · 16.12.2026

Norm: VIDEN.md §2–6, DSN *Komma – basisreglerne* (sept. 2025), PRODUCENT_BRIEF. Sikkerhed: høj for tegnsætning og store bogstaver. Middel-høj for vurderingen af, hvor let en lås kan gættes.
Backup før rettelser: /home/claude/arbejde/censorHold/holdmissioner_original.json · rettescript: ret.py · test: test_hold.js (udvidet med tjek af 2 ledetråde).
Validering efter rettelser: test_hold.js OK (824 tjek) · valider.py 48 opgaver, 0 fejl.

## Rettelser (id → problem → rettelse)
- H1-01 lås → med 3 ledetråde (RESERVE·MÅL·TASKE) kunne holdet næsten regne "reservemålmandens taske" ud, og hintet sagde forkert "ét langt ord" → ledetråde RESERVE/MÅLMANDENS/GAMLE/TASKE, kode "reservemålmandens gamle taske" (+2 synonymer), hintet er rettet
- H1-03 lås → "blå giraffer ___ tango" afslørede DANSER → del 3 = ELSKER, koden er "blå giraffer elsker tango"
- H1-03 intro → "ukendt profil inviterer til hemmelig gruppechat" er et rigtigt advarselstegn for 13-årige → nu "har sendt hele klassen en gåde med et hemmeligt løsen"
- H1-04 lås → "sovepose" kunne gættes ud fra 6 af 8 bogstaver, og hintet "noget man sover i" gav svaret → ordsætning FARS/STINKENDE/VENSTRE/GUMMISTØVLE, ny opgave og et neutralt hint ("inde i teltet")
- H2-01 lås → Villads var den eneste uden "fremmed" ting (paraply/rygsæk), så han kunne findes uden ledetråde → paraply er fjernet fra Elias (logikken med 50/50 ved 3 og 1/3 ved 2 ledetråde er uændret)
- H3-01 lås → "ugler ___ kolde pandekager" afslørede SPISER → del 2 = HADER, koden er "ugler hader kolde pandekager"
- H3-02 del 2 (R8) → et påkrævet ¶ ved "ny person og en anden mening" er ikke et tydeligt skift → skiftet er nu i tid ("Dagen efter klagede Malthe …"), "over hundrede" er ændret til "mere end hundrede", forklaring og delregel er afsnit-tid
- H3-02 lås → "bageriet" kunne gættes ud fra 6 af 8 bogstaver, og hintet "dufter af brød" afslørede det → ordsætning OVER/FRISØRENS/GRØNNE/MARKISE, nyt hint
- H3-04 del 3 → "Præsten" pegede på kirken, og "hvæsen" er usikker i RO → "En familie i Havnstrup har hørt hvæs og skrig om natten."
- H3-04 lås → KLOKKE+TÅRN og "klokketårn → kirkens" kunne gættes med 3 ledetråde → læses bagfra: "præstegårdens gamle røde lade" (lade/landbrugsbygning er sløruglens typiske ynglested, lex.dk)

## Godkendt uden ændringer
- Alle 48 deles facit: hvert obligatorisk komma står der, og (,) står kun foran nødvendige ledsætninger (en lampe/Den/Det sted/Den elev/Alle/et billede + at/om/hvor/hvad/da/mens). Den uddybende ledsætning "bamsen Bobo, der" har fast komma. Ingen sætningsknuder.
- R1 (5 dele): ingen ja/nej-spørgsmål efterfulgt af befaling eller "så", intet "!" og ingen slutpunktummer foran et bindeord.
- R7: kun sikre regler (ugedage, måneder, pinse, påskeferie, sprog og lærer foran navn står med lille; byer, lande og navne står med stort).
- R8: H3-01 og H3-03 har tydelige skift i tid.
- Forklaringerne er sande og ≤ 25 ord. Fakta om sløruglen passer (hjerteformet slør, lydløs flugt, jager efter lyd, hvæser og skriger, er nataktiv).
- Låse uden ændringer: H1-02 og H2-04 (sum), H2-02 (antal bogstaver), H2-03 (højst ca. 50 % gætbar uden én ledetråd, og hintet vises først efter 2 forkerte forsøg) og H3-03 (eliminering, 50/50 med 3 ledetråde og 1/3 med 2).

## Til værten/motoren (ikke rettet her, kun JSON)
- kodeOK godkender et svar, hvor koden står som et helt ord inde i svaret. "Asta Bo Villads Dina Elias" (H2-01) og en liste med alle fem lokaler (H3-03) bliver derfor godkendt (testet). Ret det ved at sende de forkerte muligheder med som `afledere`, eller ved at afvise svar, der nævner mere end én mulighed.
- Hvert forkert forsøg koster −10, men holdet får mindst 20 point. Derfor kan sum-låse brute-forces og stadig give point. Overvej et loft over antal forsøg.
- kodeOK tillader én tastefejl (lev ≤ 1) i hele koden. Brug derfor aldrig koder, hvor én ledetråd kun giver 1 tegn (fx cifre eller forbogstaver), for så kan den manglende ledetråd "gættes" som tastefejl.
