# Brief: revision af Jeopardy-banken til nye trin (dec 2026)

Kim har ændret trinnene. Før: 7–12 år / 13–17 år / 18+. Nu:
- **mellemtrin** = 4.–6. klasse (10–12 år)
- **udskoling** = 7.–9. klasse (13–15 år, frem mod FP9)
- **ungdom** = ungdomsuddannelser (stx, hhx, htx, hf, eud – 16–19 år)

Filerne er allerede omdøbt (fx `bank/dansk_mellemtrin.json`), men indholdet er skrevet til de gamle aldersgrupper. Du reviderer de to filer for ÉT trin. Følg `briefs/producent.md` (format og kvalitetsregler) – den er opdateret.

## Opgaver
1. **Kalibrér alle spor til det nye trin.** Niveau 1 = let for trinnet, niveau 5 = svært, men muligt. Udskift spor, der er for lette (fx indskolingsstof i mellemtrinnet) eller for svære/voksne (fx stof, kun voksne kender, i ungdom). Tjek sproget: mellemtrin = korte, konkrete sætninger.
2. **Ingen sætningsled.** Fjern alle spor om grundled, genstandsled, udsagnsled, hensynsled, sætningsled osv. Brug i stedet ordklasser og bøjning: "Skriv datid af at gå", "Skriv flertal bestemt form af et barn", "Gradbøj: god – bedre – ?", "Hvilken ordklasse er 'hurtigt' i 'Hun løber hurtigt'?". Bøjningsspor har `eksakt: true`. Tjek ALLE bøjningsformer i Retskrivningsordbogen: `python3 /home/claude/laeringsspil/udvikling/stavejagten/tools/ro2.py ord`.
3. **Kategoriændringer**, som er angivet i din opgave (nye kategorier skal have 10 nye, kildebelagte spor: 2 pr. niveau).
4. Behold 12 kategorier × 10 spor (2 pr. niveau) + 4 finaler. Behold gode, korrekte spor – du skal ikke skrive alt om.

## Kontrol før du afleverer
- `python3 /home/claude/laeringsspil/udvikling/jeopardy/build.py` skal køre uden FEJL og ende med "0 afviste facit, 0 kollisioner" (den tester også svartjekket mod hele banken).
- `python3 /home/claude/laeringsspil/udvikling/jeopardy/tools/laek.py <trin>` – ret ægte lækager (et svar, der står i en anden ledetråd).
- Brug din EGEN arbejdsmappe i /tmp (oplyst i opgaven) – andre agenter arbejder samtidig.
- Rapportér kort: hvad der er udskiftet/flyttet (tal + eksempler), nye kategorier, og hvad du er usikker på.
