# RAPPORT – OPFØLGNING EFTER REVIEW V3 RUNDE 2 (21.12.2026)
Gren v3 (fra 97abfec). SQL er kun testet mod lokal Postgres 16 – IKKE anvendt på den rigtige database.

## 1. SQL tie-break (VIGTIG) – rettet
Ved lige point afgør nu (ens i `sql/v3_flet_fremskridt.sql` · `rv_ny_vinder`, `test/mock_supabase.js` · `nyVinder` og klientens `flet()` i `spil_skabelon.html`):
1. `akt` – ny gemningstæller, som v3-klienten øger i `save()` (med i PROG_KEYS; flettet = max). En tom/frisk eller gammel stilling har lavere akt.
2. Ved lige akt (fx live v2, som ikke sender akt): `rv_fremskridt_maal` = sum(stjerner) + ejede ting + baner med niveau + mærker.
Den nye vinder kun, hvis den ikke er bagud. **Afvigelse fra briefen:** tips og niveau-*tal* er ikke med i målet, fordi de falder ved normalt spil (tip brugt, niveau ned) – så ville alle senere gemninger på samme stade tabe (også tjente mønter). I stedet tæller baner med niveau.
b5 (dobbeltforbrug): løst ved lige point (køb øger ejede ting og akt). Ikke løst: hvis den gamle fane først når flere point, vinder den grundstillingen (mønter) mens owned forenes. Det kræver delta-logik.
Klientens gamle tie-break "flest mønter" er erstattet af samme regel.

## 2. Størrelsesloft (MINDRE) – rettet
`rv_gem_fremskridt`: flettet > 40000 tegn → undtagelse "Fremskridtet er for stort"; den gamle række beholdes. Mock spejler.

## Test (del 1+2)
test_flet_sql.js (lokal PG): 426 ok – 412 stillinger SQL = mock, scenarier r2a (v3/v2), b5 (v3/v2), køb, tip brugt, niveau ned (v3/v2), flere point vinder, loft (3. gemning afvist, række 34170 tegn). Klientens nyVinder = mockens på 396 par (kører også uden Postgres).
test_motor 10211 ok · test_saetning BESTÅET · blind_c 0 falske · test_v2 206 ok.

## 3. B7 falsk vært for elever, der taster koden (VIGTIG) – rettet
- Tavlen viser koden som "52709-K3F": de 3 tegn er et kort fingeraftryk af værtens nøgle (`kortFp`, 15 bit, alfabet uden I/O/0/1; ens i vært og elev).
- Elevsiden låser ALDRIG værtens nøgle uden fingeraftryk: fuldt fra QR-linket (#fp=) eller de 3 tegn. "2 signerede tilstande"-reglen er fjernet. En gemt værtsnøgle genbruges kun, hvis den passer.
- Kun 5 cifre → "Skriv også de 3 tegn efter stregen …". Forkerte tegn → nøglen låses ikke; efter 3 forkerte tilstande står der "Tjek koden", men siden lytter videre. Små bogstaver og streg/mellemrum accepteres. QR-linket udfylder feltet med "52709-K3F".
- b7.js (nu rettet til at teste repoet; rb.js/lib.js taster hele koden): 0 af 3 fanget – alle 3 kommer ind hos den rigtige vært, mens angriberen sender hvert 300 ms. b7_kuncifre.js (kun 5 cifre): 0 af 3 låst, alle får beskeden.
- test_holdkamp: 143 ✓ (4 nye tjek: tavlens 3 tegn, taste med 3 tegn, kun cifre, forkerte tegn).
- Kendt grænse: 3 tegn = 15 bit. En angriber, der ser tavlen, kan i princippet generere nøgler, til de 3 tegn passer (~30.000 forsøg i snit). Kræver kode, der kører i minutter; QR-linket (48 bit) er stadig det sikre.

## 4. Fartkontrol i modtagPos (MINDRE) – rettet
`muligt()` regner nu fra den seneste *mulige* bevægelse efter, hvad den sidst godkendte melding viste (`sp.gr.m`):
- stille: er der gået mere end ét interval (posMs × 1,2, max over 15 s), ville en ærlig elev have meldt starten → kun net-tillæg (½ s + 40 px).
- start (ny placering/rettelse): samme, men + 0–3 s spredning + 1 s net, regnet fra da placeringen faktisk blev sendt (private svar kan vente i spanden).
- går: loft max(2 s, interval) + 0,6 s. klik: som før (værten regner stien frem).
TEST-krog `__hk.RETLOG` logger afviste positioner.
- snyd A (R2/snyd_A.js): teleport afvist (holdet når aldrig døren). Før: hele holdet ved døren efter 552 ms.
- Falske afvisninger (R2/aerlig.js, ærlige elever med piletaster + klik, 70 s, net 40–500 ms): 6, 6, 15, 15, 15, 30 elever → 0 rettelser. (Første udkast uden "regnet fra afsendelse" gav 1 falsk rettelse ved 15.)

## 5. Værtssiden i 1280×800 (MINDRE) – rettet
`tegnGulv`: hver ½ s måles gulvets top; lærredets bredde = min(kolonnens bredde, (skærmhøjde − top − 14) × 1,6), og den mørke ramme følger med. Topbjælkens titel må krympe, så knapperne ikke brydes ned på en ny linje.
R2/lay_opf.js (1280×800): gulvet 261–788 px (før: siden 909 px, bunden af gulvet skjult). Siden er stadig 861 px høj pga. smedje-feed/venteboks *under* gulvet – selve gulvet er helt synligt. Skærmbilleder: /tmp/byg4/hk_vaert_runde.png, hk_vaert_lobby.png (ikke committet).

## Slutkørsel (efter alle 5 dele, bygget med build.py, build.py --test, build_holdkamp.py)
test_motor 10211 ok · test_saetning BESTÅET (43/45) · blind_c 0 falske · test_v2 206 ok · test_holdkamp 143 ✓ 0 fejl · test_flet_sql 426 ok (lokal PG 16) · b7.js 0/3 fanget.
Ikke testet: SQL mod den rigtige Supabase (bevidst ikke anvendt) · live v2-klienten mod den nye SQL (kun simuleret som stillinger uden akt) · ægte projektor/andre opløsninger end 1280×800 · trafik-/lasttest (mylast) efter ændringerne · 3-tegns-koden mod en angriber, der genererer nøgler.
