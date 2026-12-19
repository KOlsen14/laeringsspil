# Tekstværkstedet + Holdkamp – v3 (Kims beslutninger 19.12.2026)

## Kims ord
"Kan vi arbejde på at gøre det endnu mere interaktivt, floorbaseret og derudover få inkluderet komma som en mulighed også. Eleverne skal også anvende startkommaet i den kontekstbaserede grammatik."
Svar på spørgsmål:
- Floorbaseret = **begge dele**: fælles gulv i Holdkampen (alle ser hinanden, som Stavejagten) OG mere bevægelse/interaktion i Tekstværkstedets by.
- Startkomma: **kræves altid** i spillene.
- Komma vs. punktum: "Eleverne i de større klasser skal som udgangspunkt øve sig i længere sætningskonstruktioner. Dette skal snarere belønnes, når de f.eks. bruger en hovedsætning, måske en indskudt sætning og en ledsætning eller en hovedsætning og to ledsætninger. Det belønnes altså at være kreative. Det er vigtigt, at der i begge spil er korrektur/retter, som analyserer sætningerne, og giver eleverne feedback."

## 1. Tegnmenu og bedømmelse (begge spil)
- Én fælles menu i alle klik-opgaver: **intet · komma · punktum · ?** (R1 inkluderet). Store bogstaver følger punktum/? automatisk (som nu).
- **Startkomma kræves:** alle `(,)` i banken bliver påkrævet komma. Spillets norm er "med startkomma" (korrekt efter DSN; DSN tillader også uden – det står i hvorfor-kortet, så eleverne ved, at det er spillets/klassens valg). R4's systemvalg forsvinder; R4 bliver "Startkomma – sæt det hver gang".
- Komma, hvor facit er punktum mellem to helsætninger uden bindeord (*Vi kom for sent, bussen var kørt*): **godkendt med gul markering** ("Her kan du sætte punktum eller bruge et bindeord – det gør sætningen tydeligere"). Ikke forkert (DSN kalder det ikke en fejl), men giver ikke bonus.
- Punktum foran og/men/eller/for/så, hvor facit er komma: fortsat godkendt (regel 1 fra v2).

## 2. Sætningsretteren (ny fælles motor, `saetning.js`)
Analyserer elevens egne sætninger og giver feedback. Bruges i Din tur (Tekstværkstedet) og i en ny opgavetype i Holdkampen.
- Finder: helsætninger (HS), ledsætninger (LS) ud fra indledere (at, om, når, da, hvis, fordi, selvom, mens, før, efter at, som, der, hvor, hvad, hvem, hvorfor, hvilket …), indskudte ledsætninger (LS midt i en HS, markeret af komma–indleder–…–komma), sideordnede HS med og/men/eller/for/så.
- Tjekker komma: startkomma foran LS (kræves), slutkomma efter LS først i perioden, komma efter indskudt LS, komma mellem HS med bindeord, komma i opremsning (spørger kun). Stort begyndelsesbogstav og slut-tegn (sikre).
- Viser analysen visuelt: sætningen farvet i HS/LS/indskud med en kort forklaring ("Din sætning: hovedsætning + indskudt ledsætning + ledsætning – flot konstruktion!").
- **Belønning for konstruktion** (kreativitet): point/stjerner for strukturen – HS+LS < HS+indskudt LS < HS+indskudt+LS / HS+2 LS < HS+HS+2 LS. Kun hvis kommaerne er rigtige (ellers: "næsten – tjek kommaet foran *at*").
- Tonen: spørger ved tvivl, dømmer kun det sikre; feedback i elevsprog (7.–8. kl.): "hovedsætning" og "ledsætning" må gerne bruges (de undervises), men forklaret kort første gang.
- Skal unit-testes mod mindst 120 danske sætninger (korrekte og forkerte, lavet af en sproglig specialist og tjekket af en anden), med 0 falske "forkert" på korrekte sætninger.

## 3. Holdkampen på et fælles gulv
- Canvas top-down gulv (Stavejagten/Havnstrup-stil), alle elever som figurer med holdfarve og kaldenavn; man ser de andre hold.
- Holdets 4 tekstdele ligger som "sedler" spredt på gulvet; hver elev går hen til sin seddel (kun den rette kan åbne den). Egne opgaver er "tekstkister" rundt omkring. Holdlåsen er en dør/kiste i holdets hjørne – hele holdet skal stå ved den for at åbne kodefeltet (fysisk samling = samtale).
- Ny opgavetype **Sætningssmedjen** (runde 3, eller ved en smedje-station): holdet bygger sammen én lang, korrekt sætning ud fra et emne/ordkort; Sætningsretteren analyserer og giver konstruktionspoint.
- Trafik: positioner sendes højst 4 gange/sek. pr. elev og kun ved bevægelse; værten samler og udsender samlet tilstand ≤ 4 gange/sek. Skal holdes under 80 beskeder/s med 30 elever (mål centralt + mod rigtig server).

## 4. Mere interaktiv by (Tekstværkstedet solo)
- Personer, der går rundt og reagerer, når man kommer tæt på (kort replik, nogle har en lille opgave).
- Små quests undervejs (Blooket-stil, korte): fx "Find tre sedler med fejl i kvarteret", "Hjælp kioskdamen med skiltet", en "jagt" med nedtælling.
- Sætningssmeden i hvert kvarter: Din tur bliver til "skriv en sætning med denne konstruktion" med Sætningsretteren (stiger: kvarter 1 HS+LS → kvarter 5 HS+indskud+2 LS).
- Belønning for lange korrekte konstruktioner (mønter, særlige mærker i notesbogen).
