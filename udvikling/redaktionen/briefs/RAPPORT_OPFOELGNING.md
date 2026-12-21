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
