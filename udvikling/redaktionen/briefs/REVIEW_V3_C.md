# REVIEW V3 – del C: fagligt indhold (uafhængig censor)
21.12.2026 · arbejdskopi /tmp/revC (gren v3) · scripts /tmp/revC_scripts · Status: FÆRDIG
Facit: DSN "Komma – basisreglerne" (2025) som gengivet i VIDEN.md + Kims v3-regler. Egen DSN-opslag om kolon foran replik lykkedes ikke (ro.dsn.dk renderer med JS) → R6-kolon vurderet ud fra VIDEN §4 (sikkerhed middel).

## Metode
- Bank: alle 300 opgaver (R1–R10) læst manuelt; alle startkomma-opgaver (R4 ×30 + øvrige med "(startkomma)" i forklaringen) tjekket én for én. Holdmissioner (48 dele), historie og verden scannet automatisk (ledsætningsindleder uden komma) + stikprøve.
- Automatisk: facit giver "ok" i motor.grade for alle klik/stort/afsnit-opgaver; alle har ≥1 påkrævet tegn; ingen "(,)" tilbage; forklaringer ≤ 25 ord.
- Blindtest: 80 nye sætninger (blind.json), 0 overlap med test/saetninger.json. + 69 ekstra stresssætninger + 20 snydeforsøg.

## Fund
| Alvor | Id/sætning | Problem | Forslag | Sikkerhed |
|---|---|---|---|---|
| VIGTIG | Sætningsretteren: "Jeg synes at matematik er svært men jeg øver mig." / "Han løb hurtigere end jeg havde troet, fordi …" | Manglende kommaer markeres kun som spørgsmål (sikker:false) → fuld stjerne/point, og Smedjens krav regnes som opfyldt (spil_skabelon smedTjek: opnaaet = !sikre && k.ok). Strider mod DESIGN §2 "kun hvis kommaerne er rigtige". | Ved åbne "mangler-…?"-spørgsmål: vis spørgsmålet, giv ingen stjerner/mønter før eleven har trykket igen ("Tjekket – det er rigtigt"). Komma foran men/og efter en at-ledsætning kan gøres sikker (komma kræves i begge læsninger). | høj |
| VIGTIG | "Vi spiste, da vi, når vi, hvis vi, kom hjem." (4★, 5 p) · "Min hund, som er, spiser, fordi den, er sulten hver dag." (3★) · "Han kommer, fordi han, kommer i morgen …" | Konstruktionsbelønningen kan snydes med afbrudte ledsætninger og komma mellem grundled og udsagnsled; intet flag, passerer volapyk/unikke-ord-vagter. | Nyt tjek: komma mellem grundled og udsagnsled uden indskud = spørgsmål + ingen point; en ledsætning skal have ≥1 ord efter udsagnsleddet eller ≥3 ord for at tælle. | høj |
| VIGTIG | "Han hedder H.C. og bor i Ry." | Falsk SIKKER fejl: deles efter "H.C." og "og" får "stort bogstav"-fejl. | splitSaetninger: forbogstav + punktum (initial) må ikke dele, heller ikke når næste ord har lille bogstav. | høj |
| VIGTIG | R6-2-01, R6-3-04 | Distraktoren med komma mellem to helsætninger uden bindeord ("…herfra, lommelygten virker ikke,") er "forkert" – men v3 godkender netop det komma (gul) i Kommaracet. Forklaringen siger "holdes adskilt med punktum". | Skift distraktoren til en sikker fejl (fx manglende stort bogstav: "…herfra. lommelygten …" eller punktum i stedet for komma før "sagde"). | høj |
| VIGTIG | R1-1-05 ("Komma er ikke nok."), R1-2-08 ("Sæt punktum mellem dem, ikke komma.") | Forklaringen strider mod gul-reglen (komma godkendes). | "Her slutter en hel tanke. Sæt punktum – så bliver det tydeligst." | høj |
| MINDRE | R9-1-09, R9-2-06, R9-2-09, R9-3-07, R9-3-10 | Distraktorer er kun forkerte pga. opgavens "del op i N sætninger"; forklaringerne siger "skal stå alene/skal slutte med punktum" som om komma var regelbrud. R9-2-06: komma foran "så" er i sig selv korrekt. | Forklaring: "Opgaven beder om tre sætninger – derfor punktum." | høj |
| MINDRE | Sætningsretteren: "Læg dig ned, lillebror, og sluk lyset." (= R5-3-06) | Unødigt spørgsmål "overflødigt komma foran og" på korrekt sætning (komma lukker tiltalen). | Undtag og/eller, når kommaet afslutter tiltale/indskud (komma før det ledsagende). | høj |
| MINDRE | Sætningsretteren: lille bogstav i bynavne ("Vi bor i vejle …", "fra odense") | Kendt hul bekræftet: 0 markering, fuld point. | Kort liste over danske byer/lande (som motor.js' navneliste) → spørgsmål "Er 'vejle' et navn?". | høj |
| MINDRE | Sætningsretteren: "Lige da jeg kom ind, ringede telefonen." | Analyseres som indskudt LS → 3★ i stedet for 2★ (forkert struktur, oppustet belønning). | PRAEMOD-ord først i sætningen: behandl LS som "først". | høj |
| MINDRE | saetning.js "overfl-som" | "Kommer der et udsagnsled efter 'som'?" passer ikke på "som jeg læste" (grundled først) og kalder "arbejder som lærer" en sammenligning. | "Starter der en ledsætning ved 'som' (fx 'som jeg læste', 'som bor her')? Hvis ikke – fx 'lige så høj som', 'arbejder som lærer' – skal der ikke komma." | høj |
| MINDRE | saetning.js "overfl-og" | Teksten har selv komma foran "eller" i en opremsning ("fx en opremsning, eller samme person …"). | Fjern kommaet. | høj |
| MINDRE | motor.js l. 352 (tekstretter) | Spørger "inden for eller uden for anførselstegnet?" ved `", sagde` – uden for er tilladt i DSN's "De små tegn" (VIDEN §4). | Drop spørgsmålet, eller gør det neutralt. | middel |
| MINDRE | historie S5-3, svar 2: "Hun syntes, det var sjovt …" | Ledsætning uden indleder – VIDEN §3.3 siger UNDGÅ. | "Hun syntes, at det var sjovt …" | høj |
| OK | R2–R5, R3, R7, R8, R10, holdmissioner | Ingen forkerte facit, ingen manglende startkomma, kendte tvetydige typer undgået som facit (R10's opremsning/apposition er afgjort af opgavens kontekst med antal personer). R6-kolondistraktorer (uden kolon og uden komma) er forkerte efter VIDEN §4. | – | høj (R6: middel) |

## Blindtest (80 sætninger, saetning.js)
- 40 korrekte (ordenstal, forkortelser, replikker, bynavne, indskudte LS, der/som, sideordning): **0 falske "forkert"**, 0 unødige spørgsmål, 0 forkerte opdelinger.
- 40 med elevfejl (45 forventede markeringer): **41/45 fanget (91 %)**, heraf 26 som sikre fejl; 37/40 sætninger fik mindst én markering. Missede: slutkomma efter indskud i "Min moster der bor i Aarhus kommer …", opremsning af almindelige navneord ("æbler pærer og bananer"), tiltale ("Sara kan du …"), svarord ("Ja jeg …").
- Ekstra 69 korrekte stresssætninger: 1 falsk sikker (H.C.), 2 unødige spørgsmål (tiltale+og, replik "men jeg").
- Rangorden: HS+LS 2 p < HS+indskud 3 p < HS+indskud+LS / HS+2 LS 5 p < 3+ LS 8 p – virker, men kan snydes (se ovenfor). Holdkampen er bedre beskyttet (2 emneord, bedste score tæller, loft).
