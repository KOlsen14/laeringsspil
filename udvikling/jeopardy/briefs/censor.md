# Brief: censor af Jeopardy-spørgsmål (dansk)

Du har IKKE lavet spørgsmålene. Din opgave er at finde og rette fejl, før elever spiller. Læs også producentbriefen (briefs/producent.md) for format og regler.

## Tjek HVER ledetråd (også finalerne)
1. **Sandt?** Er ledetråd, svar og forklaring korrekte i dag (december 2026)? Tjek mod troværdige kilder (lex.dk – brug søge-API'et https://lex.dk/api/v1/search?query=… til at finde permalinks – dsn.dk/search.dsn.dk, ordnet.dk, danmarkshistorien.dk, natmus.dk, ft.dk). Tjek at kilde-URL'en virker og faktisk støtter påstanden. Stavning af svar tjekkes i RO: `python3 /home/claude/laeringsspil/udvikling/stavejagten/tools/ro2.py ord`.
2. **Entydigt?** Kan en kvik elev give et ANDET svar, der også passer? Så skal ledetråden skærpes, eller svaret tilføjes som variant.
3. **Varianter:** Eleverne skriver selv. Tilføj de svar, en elev realistisk skriver og som er rigtige (ental/flertal, med/uden kendeord, efternavn, fagterm/dansk term, gængse alternative stavemåder). Spillet godtager 1–2 tastefejl selv, så tilføj IKKE tastefejl. Fjern varianter, der er for brede (fx et tal eller et ord, der også passer på et andet spor).
4. **`eksakt`:** true KUN når stavningen er det, der testes. Ellers false.
5. **Svaret står ikke i ledetråden** (heller ikke som del af et ord).
6. **Niveau og alder:** Passer sprog og sværhed til aldersgruppen (mellemtrin 4.–6. kl. / udskolingen 7.–9. kl. / ungdomsuddannelser)? Stiger sværheden fra niveau 1 til 5? Flyt eller omskriv, hvis ikke. Ingen indskolingsniveau i 13–17.
7. **Regelsprog:** Undgå "altid/aldrig", hvor der findes undtagelser.
8. **Ophavsret:** Ingen citater fra digte, sange eller bøger.
9. **Neutralitet:** Ingen holdninger om politikere/partier.
10. **Dubletter** på tværs af de to filer i din aldersgruppe (samme svar må gerne findes i både dansk og Danmark, men ikke samme ledetråd).

## Sådan arbejder du
- Ret direkte i filerne (behold formatet; 2 spor pr. niveau; 12 kategorier; 4 finaler). Erstat et spor, du ikke kan gøre sandt og entydigt, med et nyt, kildebelagt spor.
- Kør bagefter `python3 /home/claude/laeringsspil/udvikling/jeopardy/build.py` (den validerer struktur, dubletter og svar-i-ledetråd) og ret alle FEJL. ADVARSEL-linjer for andre aldersgrupper end din skal du ignorere.
- Rapportér: antal tjekkede spor, antal rettede/udskiftede (med 3–5 eksempler på de vigtigste fejl), og hvad du fortsat er usikker på.
