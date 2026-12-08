# Fælles brief – Stavespil ST8 (8. klasse, 13-15 år)

Spillet træner fejltyperne fra Hogrefes ST8 Digital (diagnostisk staveprøve). Hver fejltype = én bane med 3 niveauer.
Opgaverne må IKKE være ST8-prøvens egne ord/sætninger – nye ord, samme stavemønster.

## Eksisterende materiale (læs først)
Regneark (Claude Sheets). Læs med mcp__Claude_Docs__read (hent via ToolSearch "select:mcp__Claude_Docs__read"):
read(ref={"object":"node","id":"fc0c68a5-9f38"}, container={"kind":"project","id":"62bccaf7-1792-4f2f-85a0-705313a30c2b"}, engine="workbook", payload={"kind":"readCells","sheet":"Fejltyper","range":"A1:M19"})
og sheet "Opgavebank", range "A1:H61" (60 pilotopgaver i F2, F5, F12, SPR – genbrug ikke de samme ord).
SKRIV ALDRIG i arket.

## 1. Research (pr. fejltype)
- Hurtig ekspertorientering først. Kildehierarki: Tier 1 = dsn.dk (Retskrivningsordbogen, retskrivningsregler, Sproghjælp-pjecer), sproget.dk, lex.dk, emu.dk, Hogrefe (ST-vejledning/beskrivelser). Tier 2 = forlag (Gyldendal, Alinea, Dansk Psykologisk Forlag, Praxis), indidansk.dk, læse/stave-fagsider, ordblindeinstitutter, forskning (fx Dansklærerforeningens "Sådan staver vi"). SEO-sider afvises.
- Min. 2 uafhængige kilder pr. bærende regel. Stop efter ~5 søgninger pr. fejltype uden Tier 1/2 → markér hullet.
- Find: definition, DELREGLER (de konkrete undermønstre), typiske elevfejl, strategier/huskeregler fra undervisningspraksis, undtagelser.
- Søgebudget ca. 15 søgninger/fetches pr. fejltype.

## 2. Opgavebank – 30 opgaver pr. bane (10 på niveau 1, 10 på 2, 10 på 3)
Har banen allerede 15 pilotopgaver: lav 15 NYE (5/5/5), id -16 til -30.
- Niveau 1: hyppige hverdagsord, tydeligt mønster. Niveau 2: bøjningsformer, mindre hyppige ord. Niveau 3: svære/lavfrekvente ord, fremmedord, "find fejlen".
- Fordel opgaverne over alle delregler.
- Opgavetyper (præcis disse navne):
  - "Vælg": sætning med ___ + 2-3 svarmuligheder adskilt med " / " (facit først er OK, spillet blander).
  - "Find fejlen": sætning med PRÆCIS ÉN fejlstavet ord (fejlen skal tilhøre banens fejltype). Svarmuligheder tom. Facit = det rigtigt stavede ord.
  - "Bøj ordet": fx "en kop – flere ___". Svarmuligheder tom. Facit = én entydig form.
- KVALITETSKRAV (censor tjekker hvert punkt):
  1. Facit korrekt efter Retskrivningsordbogen. Ved tvivl: slå op (dsn.dk / ordnet.dk/ro).
  2. Hver forkert svarmulighed må IKKE være et andet gyldigt ord, der også giver mening i sætningen.
  3. Kun ét rigtigt svar. Sætningen skal gøre svaret entydigt.
  4. Forklaring: elevsprog, max 20 ord, sand. Undgå "altid/aldrig" medmindre det er sandt uden undtagelser.
  5. Alderssvarende, neutrale sætninger. Ingen rigtige elevnavne fra klassen.
  6. Opgaven skal træne NETOP banens fejltype.

## 3. Output (to filer i /home/claude/stavespil/)
- `<gruppe>_bank.json`: liste af objekter
  {"id":"F3-01","bane":"F3","niveau":1,"type":"Vælg","opgave":"…","svar":"a / b","facit":"a","forklaring":"…","delregel":"kort navn"}
- `<gruppe>_viden.json`: liste, én pr. delregel
  {"bane":"F3","delregel":"…","regel":"elevsprog, 1-2 sætninger","huskeregel":"…","eksempler":"…","typiske_fejl":"…","undervisningserfaring":"hvad virker i praksis, 1-2 sætninger","kilder":"Titel (URL); Titel (URL)","sikkerhed":"Høj/Middel/Lav"}
Valider at JSON kan parses (python -I -c "import json;json.load(open(...))").

## 4. Svar til lead
Kun: filstier + antal opgaver pr. bane + max 5 linjer om huller/usikkerheder.
