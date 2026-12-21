(function (root) {
  "use strict";
  const places = [
    {
      id:"port", name:"Færgelejet", icon:"ship", x:23, y:76, crop:"12% 87%",
      find:"Kanal", item:"En våd billet", kind:"Billetkontrollørens notat",
      riddle:"Jeg viser, at du må sejle med. Hver gang tangen bider, mister jeg en lille cirkel. Hvad ligger på bænken?",
      objects:["En køreplan","En billet","Et søkort"], pick:1,
      nudge:"Hvad får du klippet, når du går om bord?",
      text:"Tangen satte tre mærker, men kun ét blev til et hul. På bagsiden tegnede jeg fire stjerner.",
      assignment:"Skriv to sætninger. Behold modsætningen med »men« i den første.",
      rule:"»Tangen satte« og »ét blev« har hver sit grundled og udsagnsled. Sæt komma mellem helsætningerne.",
      puzzle:"På billetmaskinen står der »Mærker · huller · stjerner«. Tryk på de tre cifre i den rækkefølge.",
      format:"pad", answer:"314", hint:"Tæl først alle mærkerne. Hvor mange af dem blev til huller? Slut med antallet af stjerner.",
      reveal:"Billetten er også et kort til radioen. De tre cifre angiver den kanal, båden lytter på.",
      route:"Ved radiomasten kan du finde ud af, hvornår båden lytter.", next:"mast"
    },
    {
      id:"glass", name:"Drivhuset", icon:"leaf", x:22, y:38, crop:"12% 23%",
      find:"Retning", item:"En skjult pil", kind:"Gartnerens feltbog",
      riddle:"Jeg har en hals, men intet hoved. Jeg har en tud, men ingen næse. Min regn falder kun, når du vipper mig.",
      objects:["En urtepotte","En glasflaske","En vandkande"], pick:2,
      nudge:"Hvilken genstand kan du få til at regne over planterne?",
      text:"Da jeg løftede kanden, så jeg en pil. Jeg stod med ansigtet mod øst, og pilen pegede til venstre.",
      variants:["Da jeg løftede kanden, så jeg en pil, jeg stod med ansigtet mod øst, og pilen pegede til venstre."],
      assignment:"Skil fundet og retningen ad. Hold de to sidste oplysninger sammen med »og«.",
      rule:"»Da jeg løftede kanden« angiver tidspunktet. Slutkommaet viser, hvor den indledende ledsætning slutter.",
      puzzle:"Pilen på gulvet er mærket »Antenne«. Stil dig som gartneren. Hvilken vej peger pilen? Vælg på kompasset.",
      format:"compass", answer:"nord", hint:"Forestil dig, at du ser mod højre på kortet. Drej en kvart omgang til venstre.",
      reveal:"Under kanden lå fyrpasserens tegning. Nu ved du, hvilken vej antennen skal pege.",
      route:"Bådhusets logbog kan fortælle dig, hvem du skal kalde.", next:"boat"
    },
    {
      id:"mast", name:"Radiomasten", icon:"radio", x:84, y:37, crop:"98% 20%",
      find:"Sendetid", item:"Et afbrudt kald", kind:"Optagelse fra båden",
      riddle:"Jeg har ingen mund, men gemmer stemmer. To små hjul løber rundt, når du lytter til mig. Hvad sætter du i afspilleren?",
      objects:["Et kassettebånd","En sikring","En mikrofon"], pick:0,
      nudge:"På de to hjul sidder et langt, brunt bånd.",
      text:"Kan nogen høre os? Vores ur viser 21.00. Vi lytter igen, når der er gået en time.",
      variants:["Kan nogen høre os? Vores ur viser 21.00, vi lytter igen, når der er gået en time."],
      assignment:"Find det direkte spørgsmål. Afslut derefter beskeden om det næste kald. Punktummet inde i klokkeslættet er en del af tallet.",
      rule:"Et direkte spørgsmål slutter med spørgsmålstegn. Vi bruger startkomma før tidsledsætningen med »når«.",
      puzzle:"Det er den første optagelse fra i aften. Hvilken del af teksten fortæller, hvor længe der går? Indstil uret til det næste kald.",
      format:"clock", answer:"22", hint:"Brug 24-timersuret. Læg én time til klokkeslættet i optagelsen.",
      reveal:"Stemmen er stadig derude. Du har fundet det korte tidsrum, hvor nogen lytter.",
      route:"Se efter kanalnummeret ved færgelejet.", next:"port"
    },
    {
      id:"boat", name:"Bådhuset", icon:"anchor", x:81, y:76, crop:"93% 85%",
      find:"Bådens navn", item:"En hemmelig logbog", kind:"Nattevagtens logbog",
      riddle:"Jeg har en ryg og mange blade, men ingen grene. I mig står alt, hvad nattevagten så.",
      objects:["En redningsvest","En bog","Et træskilt"], pick:1,
      nudge:"Hvad kan du bladre i og skrive i?",
      text:"Månen steg. Alle sov. Jeg hørte en motor. Agterlygten forsvandt i tågen.",
      assignment:"Vagten har skrevet fire korte sætninger. Find dem, og giv hver sætning sit eget punktum.",
      rule:"Se efter fire par af grundled og udsagnsled. Hver ny sætning begynder med stort.",
      puzzle:"»Navnet står først, fire gange.« Tryk på fire ord i logbogen.",
      format:"letters", answer:"Maja", hint:"Vælg det første ord i hver sætning fra venstre mod højre. Begynd med »Månen«.",
      reveal:"Maja er navnet på den eneste båd, der mangler i havnen. Nu kan du kalde den ved navn.",
      route:"Find den retning, antennen skal pege i, ved drivhuset.", next:"glass"
    }
  ];
  const lake = {
    id:"lake", name:"Skovsøen", icon:"eye", x:51, y:53, crop:"52% 48%",
    kind:"En flaskepost fra Liv, øens fyrpasser", item:"Lyset under vandet",
    text:"Når det er tåget, ligner lampen på revet et havnelys. Jeg frygter, at nogen følger det.",
    assignment:"Skriv to sætninger. Hvor slutter den indledende ledsætning? Hvilke ord fortæller, hvad fyrpasseren frygter?",
    rule:"Den første ledsætning slutter efter »tåget«. I den næste sætning sætter vi startkomma før »at«.",
    puzzle:"Hvorfor har Liv mon sendt den samme advarsel i flere flasker?",
    options:["Hun vil have flere både til at finde lampen.","Hun håber, at nogen når at advare bådene om det vildledende lys.","Hun vil have havnen til at tænde endnu en lampe."],
    answer:"1", hint:"Forestil dig, hvad der sker, hvis en båd styrer mod det forkerte lys.",
    reveal:"Revets lampe kan forveksles med havnens. Nu har du en grund til at bede båden vente. Brug den i din rapport."
  };
  const finale = {
    id:"light", name:"Fyret", icon:"lock", x:54, y:23, crop:"55% 0%",
    kind:"Fyrpasserens radiobesked",
    text:"Her er Fyrøen. Vi kalder Maja på kanal 314. Vi ved, at tågen skjuler revet.\n\nDrej antennen mod nord, når klokken bliver 22. Hvis I ser tre blink, skal I vente ved bøjen. Kan I høre os?",
    variants:[
      "Her er Fyrøen. Vi kalder Maja på kanal 314.\n\nVi ved, at tågen skjuler revet. Drej antennen mod nord, når klokken bliver 22. Hvis I ser tre blink, skal I vente ved bøjen. Kan I høre os?",
      "Her er Fyrøen, vi kalder Maja på kanal 314. Vi ved, at tågen skjuler revet.\n\nDrej antennen mod nord, når klokken bliver 22. Hvis I ser tre blink, skal I vente ved bøjen. Kan I høre os?"
    ],
    assignment:"Gør kaldet klar i to afsnit. Skift efter præsentationen eller lige før instrukserne. Slut med et direkte spørgsmål. Husk navne og stedordet »I«.",
    rule:"Sæt startkomma før »at« og »når«. Sæt slutkomma efter betingelsen med »Hvis«. Stedordet »I« skrives med stort.",
    puzzle:"Du kan sende én sætning mere. Sæt »Bliv ved bøjen« og »revet ligger skjult« sammen, så mandskabet får en begrundelse.",
    options:["Bliv ved bøjen, selvom revet ligger skjult.","Bliv ved bøjen, fordi revet ligger skjult.","Bliv ved bøjen, indtil revet ligger skjult."],
    why:["Ordene angiver et tidspunkt.","Ordene stiller to ting i modsætning til hinanden.","Ledsætningen forklarer, hvorfor båden skal vente."],
    correct:1, reason:2
  };
  const notes = [
    {unlock:1, title:"Første fund", prompt:"Skriv to sætninger om et fund. Hvad så du, og hvad undrer du dig over?", minSentences:2,maxSentences:2,minParagraphs:1,maxParagraphs:1, ask:"Kan Liv se, hvad du har fundet, og hvad du stadig undrer dig over?"},
    {unlock:3, title:"Din teori", prompt:"Forbind to fund i 3–4 sætninger. Brug fx »fordi« eller »men« til at vise, hvordan de hænger sammen.", minSentences:3,maxSentences:4,minParagraphs:1,maxParagraphs:2, ask:"Hvilket ord viser sammenhængen mellem dine spor?"},
    {unlock:4, title:"Rapport fra øen", prompt:"Skriv 4–6 sætninger i to afsnit til næste vagt. Beskriv først to spor. Forklar derefter, hvad båden skal gøre og hvorfor. Brug en tom linje mellem afsnittene.", minSentences:4,maxSentences:6,minParagraphs:2,maxParagraphs:2, ask:"Hvorfor hjælper afsnitsskiftet den næste vagt?"}
  ];
  const secrets=[
    {
      id:"cave",secret:true,name:"Grotten",icon:"eye",x:51,y:82,crop:"50% 100%",needs:"port",
      kind:"Hemmelig passage · Indskrift i klippen",item:"Et mærke i saltet",
      text:"Jeg kan se, at glasset er rødt. Hvor er det hvide glas?",
      assignment:"Skriv først en iagttagelse og derefter et direkte spørgsmål.",
      rule:"Brug startkomma før »at glasset er rødt«. Det direkte spørgsmål begynder med »Hvor«.",
      puzzle:"På gulvet ligger en ramme med ordet »Havn«. I rammen sidder en rød splint. Hvilket glas har siddet i havnens lampe?",
      options:["Det hvide glas","Det røde glas","Begge glas på samme tid"],answer:"1",
      hint:"Brug det, der sidder tilbage i rammen, som bevis.",
      reveal:"Havnens lampe lyste rødt. Du tager den røde glassplint med til Liv."
    },
    {
      id:"hide",secret:true,name:"Udkigget",icon:"eye",x:29,y:19,crop:"22% 10%",needs:"mast",
      kind:"Hemmeligt udkig · En kikkert med en seddel",item:"To lys i mørket",
      text:"Når tågen letter, ser jeg to lys. Det hvide lys blinker, mens det røde lyser konstant.",
      assignment:"Skriv to sætninger. Behold beskrivelsen af begge lys i anden sætning.",
      rule:"Sæt slutkomma efter »Når tågen letter« og startkomma før »mens det røde lyser konstant«.",
      puzzle:"På kikkerten står der »Revet blinker«. Hvilket lys må derfor komme fra revet?",
      options:["Det røde lys","Begge lys","Det hvide lys"],answer:"2",
      hint:"Hvad gør det hvide lys ifølge sedlen?",
      reveal:"Det hvide lys på revet blinker. Du tager kikkertens seddel med til Liv."
    }
  ];
  const people=[
    {
      id:"ida",name:"Ida",job:"Færgevagt",x:20,y:58,coat:"#e86249",hat:"#b6312b",skin:"#fcc18b",place:"cave",
      intro:"Jeg hørte glas splintre under klippen. På min billet står der en besked. Saltet har ædt et komma.",
      ask:"Hvad var det for en lyd?",story:"Først et klirr. Så rullede der røde skår ud på stranden. Klippen lød hul, da jeg bankede på den.",
      line:"Jeg tror at der er en dør under klippen.",after:1,
      hint:"Spørg »Hvad tror jeg?« Sæt komma lige før svaret ved at trykke på ordet foran.",
      why:"»at der er en dør under klippen« er en ledsætning. Vi sætter startkomma før »at«.",
      clue:"Under sydklippen sidder en lås. Koden står på billetten ved færgelejet."
    },
    {
      id:"noa",name:"Noa",job:"Radiotekniker",x:78,y:57,coat:"#56baff",hat:"#2969c7",skin:"#bb7448",place:"hide",
      intro:"Jeg fandt en seddel i radioen. Den fortæller, hvordan vi åbner en skjult lem. Kan du genskabe kommaet?",
      ask:"Hvem har skrevet sedlen?",story:"Det ligner nattevagtens skrift. Han plejede at gå mod nordvest med en kikkert under armen.",
      line:"Den gamle lem åbner når uret slår.",after:3,
      hint:"Tidsledsætningen begynder med »når«. Tryk på ordet lige foran.",
      why:"»når uret slår« fortæller, hvornår lemmen åbner. Vi sætter startkomma før »når«.",
      clue:"Lemmen nord for drivhuset har et ur. Stil det til sendetiden fra radiomasten."
    },
    {
      id:"liv",name:"Liv",job:"Fyrpasser",x:39,y:34,coat:"#b894ff",hat:"#7451aa",skin:"#e09c70",
      intro:"På en gammel optagelse kalder en sømand ét af lysene for havnen. Jeg vil vide, om han tog fejl.",
      ask:"Hvor skal jeg lede?",story:"Spørg Ida på veststien om glasset og Noa på øststien om sedlen. Kom med begge fund, så lytter vi sammen."
    }
  ];
  const data = {places,finale,notes,lake,secrets,people};
  root.Island = data;
  if (typeof module !== "undefined") module.exports = data;
})(globalThis);
