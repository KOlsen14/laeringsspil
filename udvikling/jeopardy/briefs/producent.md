# Brief: producent af Jeopardy-spørgsmål (dansk)

Du laver ÉN fil med Jeopardy-ledetråde til et dansk læringsspil. Fagligt indhold kommer før alt andet: Alt skal være sandt, kildebelagt og passe til aldersgruppen.

## Sådan virker Jeopardy
- En tavle har 6 kategorier × 5 værdier (100–500). Ledetråden er et UDSAGN, og spilleren svarer med det, ledetråden beskriver ("Hvad er …?"/"Hvem er …?").
- Eleverne SKRIVER svaret. Derfor skal svaret være kort (1–3 ord), entydigt og kunne staves. Der må kun være ét rigtigt svar.

## Opgave
Lav de 12 kategorier, du får i din opgave, med **10 ledetråde i hver: 2 på hvert niveau 1–5** (1 = let for aldersgruppen, 5 = svær for aldersgruppen). Lav desuden **4 finale-ledetråde** (svære, gerne på tværs af kategorierne).

## Format (gem som gyldig JSON i den fil, du får oplyst, UTF-8)
```json
{
  "domaene": "dansk | danmark",
  "alder": "7-12 | 13-17 | 18+",
  "kategorier": [
    {"navn": "Ordklasser", "spor": [
      {"niveau": 1, "ledetraad": "Denne ordklasse fortæller, hvad nogen gør, fx løbe og skrive.", "svar": ["udsagnsord", "verbum", "verber", "et udsagnsord"], "form": "Hvad er", "eksakt": false, "forklaring": "Udsagnsord (verber) betegner handlinger eller tilstande.", "kilde": "https://..."}
    ]}
  ],
  "finale": [ {"kategori": "…", "ledetraad": "…", "svar": ["…"], "form": "Hvem er", "eksakt": false, "forklaring": "…", "kilde": "https://..."} ]
}
```
- `svar`: første element er det pæne facit (vises på tavlen). Tilføj ALLE rimelige varianter: med og uden kendeord, ental/flertal, fagterm og dansk term, fulde navn og efternavn (fx "H.C. Andersen", "Hans Christian Andersen", "Andersen"). Årstal som cifre ("1849").
- `form`: "Hvad er", "Hvem er", "Hvor er" eller "Hvornår er/var" – det der passer til svaret.
- `eksakt`: true KUN når stavningen selv er det, der testes (stavekategorier, sammensatte ord, bøjning). Ellers false (spillet godtager små tastefejl).
- `forklaring`: én kort sætning, der lærer noget (vises efter svaret).
- `kilde`: en konkret URL, som du faktisk har tjekket.

## Kvalitetsregler
1. **Research før du skriver.** Brug troværdige kilder: Dansk Sprognævn (dsn.dk, search.dsn.dk = Retskrivningsordbogen), ordnet.dk (Den Danske Ordbog), lex.dk (Den Store Danske), danmarkshistorien.dk, natmus.dk, ft.dk, kongehuset.dk, dst.dk, uvm.dk/emu.dk, forlagenes fagsider. Wikipedia kun som udgangspunkt, ikke som eneste kilde. Stavning tjekkes i RO: `python3 /home/claude/laeringsspil/udvikling/stavejagten/tools/ro2.py ord1 ord2` slår ord op i Retskrivningsordbogen.
2. **Entydigt.** Ledetråden må kun passe på ét svar. Undgå "altid/aldrig", hvis der findes undtagelser – skriv "de fleste".
3. **Svaret må ikke stå i ledetråden** (heller ikke som del af et ord).
4. **Ingen gentagelser:** Samme svar må ikke forekomme to gange i filen.
5. **Alderstilpasset sprog og indhold:** 7–12: korte sætninger, konkrete ting fra børns verden. 13–17: udskolingens pensum og ungdomskultur. 18+: almen voksen dannelse. Niveau 5 skal være svært, men muligt.
6. **Ophavsret:** Citér ikke digte, sangtekster eller bogpassager. Henvis til titler, forfattere og indhold med dine egne ord.
7. **Aktualitet:** Ting der kan have ændret sig (fx statsminister, regent, rekorder, indbyggertal) skal tjekkes nu (december 2026) og helst undgås, hvis de ændrer sig ofte.
8. **Neutralt:** Ingen holdninger til partier eller politikere – kun fakta.
9. Ledetråden er højst ca. 25 ord (7–12: højst ca. 18 ord).

## Til sidst
- Valider at filen er gyldig JSON: `python3 -c "import json;json.load(open('FIL'))"`.
- Tjek selv: 12 kategorier × 10 spor, 2 pr. niveau, 4 finaler, ingen dublet-svar.
- Rapportér kort: antal spor, hvilke kilder du mest brugte, og ledetråde du selv er usikker på (id/kategori + hvorfor).
