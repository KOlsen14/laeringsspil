/* Kommaracet – spørgsmålsbank. Samme indhold som Kommajagten (rettet efter evaluator 2026-11-21).
   Tilføj nye sætninger her; formatet er beskrevet i Kommajagten. */
window.LEVELS = [
  {
    id: "hl", nr: 1, type: "classify",
    name: "Hoved eller led?",
    blurb: "Er den markerede del en hovedsætning eller en ledsætning?",
    task: "Er den markerede del en hovedsætning eller en ledsætning?",
    rule: `<h3>Hovedsætning og ledsætning</h3>
      <p>En <b>hovedsætning</b> kan stå alene og give mening. En <b>ledsætning</b> kan ikke stå alene – den hænger på en hovedsætning og starter som regel med en ledsætningsindleder (at, som, der, fordi, når, hvis …).</p>
      <p><b>Ikke-testen:</b> Sæt »ikke« ind. I en ledsætning står »ikke« <i>før</i> udsagnsleddet: <span class="ex">… fordi jeg ikke er syg.</span> I en hovedsætning står det <i>efter</i>: <span class="ex">Jeg er ikke syg.</span></p>`,
    items: [
      { s: "[Jeg bliver hjemme i dag], fordi jeg er syg.", a: "H", why: "»Jeg bliver hjemme i dag« kan stå alene. Ikke-testen: »Jeg bliver ikke hjemme« – ikke står efter udsagnsleddet." },
      { s: "Jeg bliver hjemme i dag, [fordi jeg er syg].", a: "L", why: "»fordi« er en ledsætningsindleder, og »fordi jeg er syg« kan ikke stå alene. Ikke-testen: »fordi jeg ikke er syg« – ikke står før udsagnsleddet." },
      { s: "[Når klokken ringer], går vi ud.", a: "L", why: "»når« indleder ledsætningen. Ikke-testen: »når klokken ikke ringer«." },
      { s: "Når klokken ringer, [går vi ud].", a: "H", why: "Det er hovedsætningen. Udsagnsleddet »går« står før grundleddet »vi«, fordi ledsætningen står først – så bytter de plads. Ikke-testen: »går vi ikke ud«." },
      { s: "Hun sagde, [at filmen var god].", a: "L", why: "»at« indleder ledsætningen. Ikke-testen: »at filmen ikke var god«." },
      { s: "Drengen, [som vandt løbet], er min fætter.", a: "L", why: "»som« indleder en ledsætning, der er skudt ind midt i hovedsætningen og fortæller noget om drengen." },
      { s: "[Min søster spiller fodbold], og min bror spiller håndbold.", a: "H", why: "»Min søster spiller fodbold« kan stå alene. Begge halvdele er hovedsætninger, bundet sammen af »og«." },
      { s: "Vi ved ikke, [om bussen kommer].", a: "L", why: "»om« indleder ledsætningen. Ikke-testen: »om bussen ikke kommer«." },
      { s: "[Jeg kan godt lide pizza], men jeg spiser det sjældent.", a: "H", why: "»Jeg kan godt lide pizza« kan stå alene. Ikke-testen: »Jeg kan ikke lide pizza«." },
      { s: "Det var koldt, [da vi gik hjem].", a: "L", why: "»da« indleder ledsætningen. Ikke-testen: »da vi ikke gik hjem«." },
      { s: "Han løb hurtigt, [selvom han var træt].", a: "L", why: "»selvom« indleder ledsætningen. Ikke-testen: »selvom han ikke var træt«." },
      { s: "Hvis det regner, [aflyser vi turen].", a: "H", why: "Det er hovedsætningen. Ledsætningen »Hvis det regner« står først, derfor kommer udsagnsleddet »aflyser« før grundleddet »vi«." },
      { s: "Vi spiste kage, [mens vi så film].", a: "L", why: "»mens« indleder ledsætningen. Ikke-testen: »mens vi ikke så film«." },
      { s: "Jeg ved ikke, [hvem der har taget min cykel].", a: "L", why: "»hvem« indleder en spørgende ledsætning. Den kan ikke stå alene som et udsagn." }
    ]
  },
  {
    id: "ind", nr: 2, type: "pick",
    name: "Find indlederen",
    blurb: "Tryk på det ord, der starter ledsætningen.",
    task: "Tryk på ledsætningsindlederen.",
    rule: `<h3>Ledsætningsindledere</h3>
      <p>Ledsætninger starter typisk med et af disse ord: <b>at, som, der, om, hvis, når, da, fordi, selvom, mens, før, efter at, indtil, hvor, hvad, hvem, hvorfor</b>.</p>
      <p><b>Pas på:</b> »at« foran et udsagnsord i navneform (<span class="ex">at spise, at løbe</span>) er <i>ikke</i> en ledsætningsindleder. Og »der« i <span class="ex">Der står en mand</span> er heller ikke en indleder.</p>`,
    items: [
      { s: "Vi går en tur, hvis solen skinner.", a: "hvis", why: "»hvis« starter ledsætningen »hvis solen skinner«." },
      { s: "Læreren spurgte, om vi havde læst lektier.", a: "om", why: "»om« starter ledsætningen »om vi havde læst lektier«." },
      { s: "Bogen, som jeg læser, er spændende.", a: "som", why: "»som« starter den indskudte ledsætning »som jeg læser«." },
      { s: "Jeg tror, at det bliver regnvejr.", a: "at", why: "Her starter »at« en ledsætning med eget grundled (det) og udsagnsled (bliver)." },
      { s: "Han kom for sent, fordi bussen var forsinket.", a: "fordi", why: "»fordi« starter ledsætningen »fordi bussen var forsinket«." },
      { s: "Mens vi ventede, begyndte det at sne.", a: "Mens", why: "»Mens« starter ledsætningen. Fælden er »at sne«: »at« står foran et udsagnsord i navneform og er ikke en indleder." },
      { s: "Det er huset, hvor min mormor bor.", a: "hvor", why: "»hvor« starter ledsætningen »hvor min mormor bor«." },
      { s: "Da filmen var slut, gik vi hjem.", a: "Da", why: "»Da« starter ledsætningen »Da filmen var slut«, som står før hovedsætningen." },
      { s: "Selvom det var sent, ville ingen sove.", a: "Selvom", why: "»Selvom« starter ledsætningen »Selvom det var sent«." },
      { s: "Pigen, der vandt, fik en pokal.", a: "der", why: "Her betyder »der« det samme som »som«: »Pigen, som vandt …«. Så er det en ledsætningsindleder." },
      { s: "Jeg ved ikke, hvad han mener.", a: "hvad", why: "»hvad« starter den spørgende ledsætning »hvad han mener«." },
      { s: "Vi blev inde, indtil regnen stoppede.", a: "indtil", why: "»indtil« starter ledsætningen »indtil regnen stoppede«." },
      { s: "Hun lærte at spille guitar, før hun fyldte ti.", a: "før", why: "»før« starter ledsætningen »før hun fyldte ti«. »at spille« er navneform – det »at« er ikke en indleder." },
      { s: "Det var så koldt, at søen frøs til.", a: "at", why: "»at« starter ledsætningen »at søen frøs til« med eget grundled (søen) og udsagnsled (frøs)." }
    ]
  },
  {
    id: "og", nr: 3, type: "og",
    name: "Komma ved og",
    blurb: "Skal der komma før »og« – eller ej?",
    task: "Skal der sættes komma før »og«?",
    rule: `<h3>Komma ved og</h3>
      <p>Sæt <b>komma før og</b>, når »og« binder to hovedsætninger sammen – altså når der efter »og« kommer et <i>grundled og et udsagnsled</i> – også selvom det er den samme person igen: <span class="ex">Jeg spiser, og min søster sover.</span> <span class="ex">Jeg spiser, og jeg læser avis.</span></p>
      <p><b>Intet komma</b>, når »og« binder ord eller led sammen, eller når der ikke står noget grundled efter »og«: <span class="ex">Jeg spiser og læser avis.</span></p>
      <p>Samme regel gælder for <b>men, for</b> og <b>eller</b>.</p>`,
    items: [
      { s: "Jeg spiser morgenmad og min søster sover stadig.", a: true, why: "Efter »og« kommer et nyt grundled (min søster) og et udsagnsled (sover). To hovedsætninger → komma." },
      { s: "Jeg spiser morgenmad og læser avis.", a: false, why: "Efter »og« står der intet grundled – »jeg« står ikke igen. Det er stadig én hovedsætning → intet komma." },
      { s: "Mads og Emma går i samme klasse.", a: false, why: "»og« binder to navne sammen til ét grundled. Ingen ny sætning → intet komma." },
      { s: "Det regnede hele dagen og vi blev indenfor.", a: true, why: "»vi blev indenfor« er en ny hovedsætning med eget grundled (vi) → komma." },
      { s: "Hun tog jakken på og gik ud.", a: false, why: "Efter »og« står der intet grundled – »hun« står ikke igen foran »gik«. Én hovedsætning → intet komma." },
      { s: "Vi købte æbler, pærer og bananer.", a: false, why: "En opremsning. »og« binder ord sammen, ikke sætninger → intet komma." },
      { s: "Klokken ringede og eleverne løb ud i skolegården.", a: true, why: "Nyt grundled (eleverne) og udsagnsled (løb) efter »og« → komma." },
      { s: "Han trænede hårdt og vandt løbet.", a: false, why: "Efter »og« står der intet grundled – »han« står ikke igen foran »vandt«. Én hovedsætning → intet komma." },
      { s: "Min far laver mad og min mor dækker bord.", a: true, why: "To hovedsætninger med hver sit grundled (min far / min mor) → komma." },
      { s: "Jeg har en hund og to katte.", a: false, why: "»og« binder »en hund« og »to katte« sammen. Ingen ny sætning → intet komma." },
      { s: "Solen skinnede og fuglene sang.", a: true, why: "»fuglene sang« er en ny hovedsætning → komma." },
      { s: "Vi tog bussen til byen og købte nye sko.", a: false, why: "Efter »og« står der intet grundled – »vi« står ikke igen foran »købte«. Én hovedsætning → intet komma." },
      { s: "Jeg ringede til ham og han tog den ikke.", a: true, why: "Nyt grundled (han) og udsagnsled (tog) → komma." },
      { s: "Jeg spiste morgenmad og jeg læste avis.", a: true, why: "Fælde! Det er den samme person, men »jeg« står igen efter »og«. Så er »jeg læste avis« en ny hovedsætning med grundled og udsagnsled → komma." },
      { s: "Hun gik hjem og hun lavede lektier.", a: true, why: "»hun« står igen efter »og«. Grundled (hun) + udsagnsled (lavede) = ny hovedsætning → komma, selvom det er den samme person." },
      { s: "Hun smilede og vinkede til os.", a: false, why: "Efter »og« står der intet grundled – »hun« står ikke igen foran »vinkede«. Én hovedsætning → intet komma." }
    ]
  },
  {
    id: "start", nr: 4, type: "commas",
    name: "Startkomma",
    blurb: "Sæt komma foran ledsætningen. Nogle sætninger skal slet ikke have komma.",
    task: "Tryk mellem ordene for at sætte komma. Nogle sætninger skal ikke have nogen.",
    rule: `<h3>Startkomma</h3>
      <p>Sæt <b>komma foran en ledsætning</b>: <span class="ex">Jeg håber, at du kommer.</span> Det gælder også, når indlederen er udeladt: <span class="ex">Jeg tror, du har ret.</span></p>
      <p><b>Fælder uden komma:</b> »at« + navneform (<span class="ex">Jeg glæder mig til at se filmen</span>) og sammenligninger med »end« som <span class="ex">Han er højere end sin far</span>.</p>`,
    items: [
      { s: "Jeg håber, at du kommer til festen.", why: "»at du kommer til festen« er en ledsætning. Startkomma: komma foran den." },
      { s: "Vi tager til stranden, hvis vejret er godt.", why: "Komma foran ledsætningen, der starter med »hvis«." },
      { s: "Hun ved ikke, hvor hendes telefon er.", why: "»hvor« indleder ledsætningen → komma foran." },
      { s: "Jeg blev glad, da jeg fik brevet.", why: "»da« indleder ledsætningen → komma foran." },
      { s: "Han spurgte, om jeg ville med i biografen.", why: "»om« indleder ledsætningen → komma foran." },
      { s: "Vi skal øve os, fordi vi har prøve på fredag.", why: "»fordi« indleder ledsætningen → komma foran." },
      { s: "Det er den bog, som alle taler om.", why: "»som« indleder ledsætningen → komma foran." },
      { s: "Jeg glæder mig til at se filmen.", why: "Intet komma. »at se« er navneform – der er ingen ledsætning i sætningen." },
      { s: "Hun har lovet at hjælpe mig med lektierne.", why: "Intet komma. »at hjælpe« er navneform – der er ingen ledsætning." },
      { s: "Min bror er højere end min far.", why: "Intet komma. »end min far« er en sammenligning uden eget udsagnsled – ikke en ledsætning." },
      { s: "Jeg kender en pige, der kan tale fem sprog.", why: "»der« indleder ledsætningen (= som) → komma foran." },
      { s: "Han sagde, at han var træt, fordi han havde spillet hele natten.", why: "To ledsætninger efter hinanden: komma foran »at« og komma foran »fordi«." },
      { s: "Vi ventede, indtil bussen kom.", why: "»indtil« indleder ledsætningen → komma foran." },
      { s: "Det var tydeligt, at hun var sur.", why: "»at hun var sur« er en ledsætning → komma foran." }
    ]
  },
  {
    id: "indsk", nr: 5, type: "commas",
    name: "Først og indskudt",
    blurb: "Ledsætninger der står først – eller er skudt ind midt i sætningen.",
    task: "Tryk mellem ordene for at sætte komma.",
    rule: `<h3>Ledsætning først og indskudte ledsætninger</h3>
      <p>Står ledsætningen <b>først</b>, sættes komma <b>efter</b> den: <span class="ex">Når jeg kommer hjem, laver jeg lektier.</span></p>
      <p>Er ledsætningen <b>skudt ind</b> midt i hovedsætningen, sættes komma på <b>begge sider</b>: <span class="ex">Manden, der bor ved siden af, har tre hunde.</span></p>
      <p><b>Tip:</b> Står ledsætningen <i>inde i</i> hovedsætningen, så der kommer mere af hovedsætningen bagefter? Så er den indskudt.</p>`,
    items: [
      { s: "Når jeg kommer hjem, laver jeg lektier.", why: "Ledsætningen »Når jeg kommer hjem« står først → komma efter den. Bagefter starter hovedsætningen med udsagnsleddet »laver«." },
      { s: "Hvis du skynder dig, kan du nå bussen.", why: "Ledsætningen står først → komma efter den." },
      { s: "Fordi det sneede, blev kampen aflyst.", why: "Ledsætningen står først → komma efter den." },
      { s: "At han vandt, overraskede alle.", why: "»At han vandt« er en ledsætning, der står først (den er faktisk grundled i sætningen) → komma efter den." },
      { s: "Selvom hun var nervøs, holdt hun en flot tale.", why: "Ledsætningen står først → komma efter den." },
      { s: "Manden, der bor ved siden af, har tre hunde.", why: "Indskudt ledsætning → komma på begge sider. Løft den ud: »Manden har tre hunde«." },
      { s: "Cyklen, som jeg fik i fødselsdagsgave, er blevet stjålet.", why: "Indskudt ledsætning → komma på begge sider. Tilbage: »Cyklen er blevet stjålet«." },
      { s: "Filmen, vi så i går, var uhyggelig.", why: "Indskudt ledsætning, hvor »som« er udeladt (Filmen, som vi så i går …). Komma på begge sider." },
      { s: "Huset, hvor jeg voksede op, er revet ned.", why: "Indskudt ledsætning → komma på begge sider. Tilbage: »Huset er revet ned«." },
      { s: "Da vi kom frem, var butikken lukket.", why: "Ledsætningen står først → komma efter den." },
      { s: "Eleverne, som havde glemt idrætstøj, måtte se på.", why: "Indskudt ledsætning → komma på begge sider. Tilbage: »Eleverne måtte se på«." },
      { s: "Mens vi spiste, ringede telefonen.", why: "Ledsætningen står først → komma efter den." },
      { s: "Min mormor, der er 80 år, cykler stadig hver dag.", why: "Indskudt ledsætning → komma på begge sider. Tilbage: »Min mormor cykler stadig hver dag«." },
      { s: "Efter at vi havde spist, gik vi en tur.", why: "»Efter at« indleder ledsætningen, der står først → komma efter den." }
    ]
  },
  {
    id: "mester", nr: 6, type: "commas", master: true,
    name: "Mesterbanen",
    blurb: "Alle reglerne på én gang. Flere kommaer i hver sætning.",
    task: "Sæt alle de kommaer, der skal være. Brug alle reglerne.",
    rule: `<h3>Alle reglerne</h3>
      <p>1. <b>Komma foran</b> en ledsætning (startkomma).</p>
      <p>2. <b>Komma efter</b> en ledsætning, der står først.</p>
      <p>3. <b>Komma på begge sider</b> af en indskudt ledsætning.</p>
      <p>4. <b>Komma før og, men, for, eller</b>, når der kommer en ny hovedsætning med eget grundled. Intet komma, når der ikke står noget grundled efter »og«.</p>
      <p>5. <b>Intet komma</b> ved »at« + navneform.</p>`,
    items: [
      { s: "Jeg ved, at du har travlt, men kan du hjælpe mig?", why: "Komma foran ledsætningen »at du har travlt«. Komma før »men«, fordi der kommer en ny hovedsætning med eget grundled (du) og udsagnsled (kan)." },
      { s: "Pigen, som sidder ved vinduet, hedder Sara, og hun er ny i klassen.", why: "Indskudt ledsætning → komma på begge sider. Komma før »og«, fordi »hun er ny i klassen« er en ny hovedsætning." },
      { s: "Hvis du vil med, skal du skynde dig, for bussen kører nu.", why: "Komma efter ledsætningen, der står først. Komma før »for«, fordi »bussen kører nu« er en ny hovedsætning." },
      { s: "Jeg spurgte, om han ville med, men han havde ikke tid.", why: "Komma foran »om«-ledsætningen. Komma før »men«, fordi der kommer en ny hovedsætning (han havde)." },
      { s: "Da kampen var slut, jublede fansene og sang.", why: "Komma efter ledsætningen, der står først. Intet komma før »og«: der står intet grundled foran »sang«." },
      { s: "Hunden, der havde været væk i to dage, kom hjem og spiste hele skålen.", why: "Indskudt ledsætning → komma på begge sider. Intet komma før »og«: der står intet grundled foran »spiste«." },
      { s: "Vi spiste pizza og drak sodavand, mens vi så fodbold.", why: "Intet komma før »og«: der står intet grundled foran »drak«. Startkomma foran »mens«-ledsætningen." },
      { s: "Hun sagde, at hun var syg, og derfor blev hun hjemme.", why: "Komma foran »at«-ledsætningen. Komma før »og«, fordi »derfor blev hun hjemme« er en ny hovedsætning med grundled (hun) og udsagnsled (blev)." },
      { s: "Selvom vi tabte, var vi glade, fordi vi havde kæmpet.", why: "Komma efter ledsætningen, der står først. Startkomma foran »fordi«-ledsætningen." },
      { s: "Min ven, der bor i Odense, kommer på besøg, når det bliver jul.", why: "Indskudt ledsætning → komma på begge sider. Startkomma foran »når«-ledsætningen." },
      { s: "Jeg tror, han har glemt det.", why: "Ledsætning med udeladt »at« (Jeg tror, at han har glemt det). Startkomma gælder stadig." },
      { s: "Det begyndte at regne, og vi løb ind.", why: "»at regne« er navneform – intet komma dér. Komma før »og«, fordi »vi løb ind« er en ny hovedsætning." },
      { s: "Læreren forklarede, hvorfor kommaer er vigtige, og vi øvede os bagefter.", why: "Komma foran »hvorfor«-ledsætningen. Komma før »og«, fordi »vi øvede os bagefter« er en ny hovedsætning." },
      { s: "Han kom ind og satte sig, men ingen sagde noget.", why: "Intet komma før »og«: der står intet grundled foran »satte«. Komma før »men«, fordi »ingen sagde noget« er en ny hovedsætning med eget grundled." }
    ]
  }
];
