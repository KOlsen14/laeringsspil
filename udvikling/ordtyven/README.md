# Ordtyven

**Idé:** Sproget er værktøjet, ikke prøven. Hver ting i Havnstrup har en sætning med ét løst ord ("Havet er vredt"). Eleven tager ordet og sætter det et andet sted, og byen bliver, som sætningen siger. Der er ingen rigtige og forkerte svar, kun følger.

**Mål:** Få skibet Håbet hjem. Ring med klokken, når du er klar. 13 slutninger og en regning: hvem fik det bedre og værre?

**Faglighed:** ordklasser (et ord passer kun på en plads af samme klasse: hvordan er det / hvad gør det / hvad er det lavet af), besjæling, metafor, ordvalg og synsvinkel (skriveopgaven "Morgenen efter").

**Valg og fravalg:** to lommer, ord kan flyttes, men ikke laves. Tager man glød fra ovnen til fyret, er der ikke brød i morgen.

## Filer (`../../ordtyven/`)
- `data.js`: ord, sætninger og alle virkninger (første tegn + - 0 = følgen for den, det går ud over), slutninger.
- `motor.js`: reglerne, uden skærm. Nyt indhold: ret data.js og kør test_motor.js.
- `verden.js`: Three.js-byen, gang, stifinder, slutfilm. API: `window.Verden`.
- `spil.js`: lomme, valg, bog, råd, slutning, skriveopgave. Gemmer i localStorage (`ordtyven-*`). Ingen database.

- `naetter.js`: 24 nætter (samme ord, nye pladser) med længden på de korteste kendte veje. Laves af `node lav_naetter.js 24`, som også skriver `test/veje.json`. Nat 1 er den, der står i data.js.

**Duel:** to hold på hver sin computer vælger samme nat og tid. Intet net eller login. Uret ringer selv med klokken, der er ét forsøg, og regnskabet slutter med et mundtligt forsvar på 0–3 point. Pointene står i `point()` i spil.js.

## Test
- `node test/test_motor.js 60`: alle virkninger, alle slutninger kan nås, en gennemspillet nat på 25 træk (søgeren i lav_naetter.js kender kortere veje).
- `NODE_PATH=… node test/spil_test.js [url] [billedmappe]`: spiller med rigtige klik i siden, også de kendte veje i fire nætter (`ALLE=1` tager alle 24). Uden url bruges de lokale filer (THREE=<three.module.min.js>).
- `node test/skud.js <mappe>`: billeder. `?stop3d` tegner kun på kommando.
