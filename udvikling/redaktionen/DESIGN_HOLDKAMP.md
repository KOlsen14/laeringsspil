# Tekstværkstedet – Holdkamp (Kims beslutning 16.12.2026)

## Kims ord
"Hold á 4, som så kan spille mod andre hold i en runde. Runderne varer 5 min. Og der skal være en highscore." Beslutninger: (1) opgaverne blandes – lidt individuelt, lidt fælles; (2) highscoren gælder for alle, som spiller spillet; (3) 3 runder pr. kamp (ca. 20 min). Byg inden for en realistisk tidshorisont.

## Forløb
1. **Lærerskærm** (`redaktionen/holdkamp/vaert.html`, på projektoren): læreren logger ind med sin Tekstværkstedet-lærerkonto, vælger klasse og klassetrin og starter en kamp → stor kampkode (4–5 cifre) + QR/link.
2. **Elever** (`redaktionen/holdkamp/index.html`): skriver kampkode + kaldenavn. Er de logget ind i Tekstværkstedet (samme browser), logges deres svar også til lærersiden; ellers spiller de som gæst.
3. **Hold:** Værten fordeler automatisk i blandede hold à 4 (3 eller 5 hvis det ikke går op). Læreren kan trække elever mellem hold. Holdene får sjove, forudbestemte navne (fx "Kommakrigerne", "Punktumpatruljen") – ingen fritekst-holdnavne (fordi highscoren er offentlig).
4. **3 runder à 5 min**, fælles ur (Kahoot-model: starter når læreren trykker). Runde 1 = niveau 1, runde 2 = niveau 2, runde 3 = niveau 3. Mellem runderne: 45 sek. resultattavle på projektoren.
5. **Hver runde = én holdmission:**
   - **Egen opgave (individuelt):** hver elev løser bankopgaver fra rundens regler i sit eget tempo (så mange som muligt på 5 min). Rigtigt i første forsøg giver point til holdet.
   - **Holdteksten (fælles):** en kort mysterie-tekst delt i 4 dele – hver elev har sin del på sin skærm og skal tegnsætte den. Når en del er rettet, får eleven en **ledetråd** (et ord), som KUN vises på hans/hendes skærm.
   - **Holdlåsen:** holdet skal sige deres ledetråde højt til hinanden og samle koden. Alle på holdet kan skrive koden; låsen giver stor bonus. Samarbejdet er nødvendigt.
   - Lås og holdtekst kan løses når som helst i runden; egne opgaver fylder resten af tiden.
6. **Point:** egen opgave rigtigt i første forsøg = 10/15/20 (niveau 1/2/3); holdtekst-del rigtigt i første forsøg = 20; holdlås = 60 (−10 pr. forkert kodeforsøg, mindst 20). Tid er kun tiebreak (tidspunkt for åbnet lås).
7. **Ingen udskamning:** kun holdets point vises. Ingen individuel rangliste. Lærersiden viser stadig den enkelte elevs svar (loggede ind).
8. **Highscore for alle:** efter sidste runde gemmer værten holdenes resultater. Highscoren (top 20 i alt + top 10 denne uge) vises på lærerskærmen og på holdkamp-forsiden: holdnavn, klassetrin, point, dato. Ingen skole-, klasse- eller elevnavne.

## Indhold – `bank/holdmissioner.json`
```
[{"id":"H1-01","niveau":1,"regler":["R1","R2"],"titel":"…","intro":"1–2 sætninger",
  "dele":[{"bane":"R1","tekst":"<bank-markup>","ledetraad":"ORD","forklaring":"…"} ×4],
  "laas":{"opgave":"…","kode":["…","synonym"],"hint":"…"}}]
```
- 12 missioner: 4 pr. niveau, så to kampe i træk ikke får samme. Hver del 1–2 sætninger (12–35 ord), samme markup- og kvalitetsregler som banken (VIDEN.md, PRODUCENT_BRIEF.md). Hver del har mindst ét påkrævet tegn.
- Regler pr. niveau: niveau 1 = R1/R2/R7; niveau 2 = R3/R4/R5; niveau 3 = blandet R2–R8 (ingen vælg-baner i delene).
- Låsen: koden kan kun findes ved at kombinere alle 4 ledetråde (fx fire ord der danner et sted, eller fire bogstaver/ord i rækkefølge efter delenes nummer).

## Teknik
- Talløbet-/Jeopardy-mønstret: Supabase Realtime broadcast, ingen database under spillet. Hovedkanal `rvhold-KODE` (værten sender roster/hold/ur/opgaver/point), kanal `rvhold-KODE-ind` (kun værten lytter; elever sender via REST). `jeopardy/sikker.js` til signering/kryptering. Værten er autoritativ og bedømmer svar (eleverne sender deres tegn, ikke "rigtigt/forkert"), sender ledetråde kun til den rette elev.
- Værtens ur i Web Worker. seq-numre, gensend indtil bekræftet, frakoblet efter ~15 sek.
- Kvoteregnestykket for 30 elever skal stå i README.
- Highscore: tabel `rv_highscore` i projektet `tekstvaerkstedet`; kun lærer (authenticated) gemmer via RPC; alle læser via RPC `rv_hent_highscore`.
