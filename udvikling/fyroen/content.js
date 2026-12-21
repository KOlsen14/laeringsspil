(function (root, factory) {
  const content = factory();
  if (typeof module === "object" && module.exports) module.exports = content;
  root.TEKSTVAERKSTEDET_CONTENT = content;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const quests = [
    {
      id: "faergen",
      number: 1,
      title: "Den tomme færge",
      world: "Tåget færgeleje",
      textType: "Vagtjournal",
      dek: "En færge lægger til uden passagerer. En billet peger frem i tiden.",
      focus: "Punktum, stort begyndelsesbogstav, komma mellem helsætninger og afsnit.",
      rawText: "klokken 21.14 lagde færgen til men ingen steg af på bænken lå en våd billet den var stemplet med morgendagens dato jeg hørte tre korte signaler fra fyrøen derefter blev lyset slukket nogen havde skrevet 314 på bagsiden af billetten",
      variants: [
        "Klokken 21.14 lagde færgen til, men ingen steg af. På bænken lå en våd billet. Den var stemplet med morgendagens dato.\n\nJeg hørte tre korte signaler fra Fyrøen. Derefter blev lyset slukket. Nogen havde skrevet 314 på bagsiden af billetten.",
        "Klokken 21.14 lagde færgen til, men ingen steg af. På bænken lå en våd billet. Den var stemplet med morgendagens dato.\n\nJeg hørte tre korte signaler fra Fyrøen. Derefter blev lyset slukket.\n\nNogen havde skrevet 314 på bagsiden af billetten."
      ],
      reading: [
        {
          level: "På linjerne",
          prompt: "Hvornår lagde færgen til?",
          options: ["Klokken 21.14", "Klokken 22.14", "Det står ikke i teksten"],
          correct: 0,
          hint: "Find det første klokkeslæt i journalen."
        },
        {
          level: "Mellem linjerne",
          prompt: "Hvad gør billetten mest mistænkelig?",
          options: ["Den er våd", "Den har morgendagens dato", "Den ligger på en bænk"],
          correct: 1,
          hint: "Hvilken oplysning bryder med den tid, fortælleren befinder sig i?"
        },
        {
          level: "Bag linjerne",
          prompt: "Hvilken forklaring er bedst underbygget?",
          options: ["Billetten er en planlagt besked", "Færgen sejlede forkert", "En passager glemte tilfældigt billetten"],
          correct: 0,
          hint: "Sæt den usædvanlige dato sammen med tallet på bagsiden."
        }
      ],
      combine: {
        left: "Billetten var våd.",
        right: "Billetten kunne stadig læses.",
        options: [
          "Billetten var våd, men den kunne stadig læses.",
          "Billetten var våd, derfor den kunne stadig læses.",
          "Billetten var våd den kunne stadig læses."
        ],
        correct: 0,
        why: ["Men viser en modsætning", "Men viser en rækkefølge", "Men viser en årsag"],
        whyCorrect: 0
      },
      clues: [
        {
          slot: "tal",
          value: "314",
          prompt: "Hvor hører tallet på billetten hjemme?",
          options: ["Vælg felt", "Tal · 314", "Retning · nord", "Tidspunkt · 22"]
        }
      ],
      transfer: {
        prompt: "Skriv præcis to sætninger om et spor, der ikke burde være på færgelejet. Lad anden sætning gøre sporet mere mystisk.",
        minSentences: 2,
        maxSentences: 2,
        minParagraphs: 1,
        maxParagraphs: 1,
        reflection: "Hvilket tegnvalg hjalp mest med at gøre de to tanker tydelige?"
      },
      publishLabel: "Arkivér vagtjournalen"
    },
    {
      id: "drivhuset",
      number: 2,
      title: "Drivhusets frekvens",
      world: "Forladt forsøgsstation",
      textType: "Undersøgelsesnotat",
      dek: "Jordspor ender ved en skjult besked. En radio mangler sit batteri.",
      focus: "Komma mellem helsætninger, komma efter ledsætning og funktionelle afsnit.",
      rawText: "i drivhuset var luften varm og ruderne duggede emil fandt en radio under arbejdsbordet men batteriet var taget ud på gulvet lå friske jordspor sporene førte ikke mod døren de endte ved en tom potte da emil løftede potten fandt han et kort med en besked antennen skulle drejes mod nord klokken 22",
      variants: [
        "I drivhuset var luften varm, og ruderne duggede. Emil fandt en radio under arbejdsbordet, men batteriet var taget ud.\n\nPå gulvet lå friske jordspor. Sporene førte ikke mod døren. De endte ved en tom potte. Da Emil løftede potten, fandt han et kort med en besked. Antennen skulle drejes mod nord klokken 22.",
        "I drivhuset var luften varm, og ruderne duggede. Emil fandt en radio under arbejdsbordet, men batteriet var taget ud. På gulvet lå friske jordspor.\n\nSporene førte ikke mod døren. De endte ved en tom potte. Da Emil løftede potten, fandt han et kort med en besked. Antennen skulle drejes mod nord klokken 22.",
        "I drivhuset var luften varm, og ruderne duggede. Emil fandt en radio under arbejdsbordet, men batteriet var taget ud.\n\nPå gulvet lå friske jordspor. Sporene førte ikke mod døren. De endte ved en tom potte. Da Emil løftede potten, fandt han et kort med en besked.\n\nAntennen skulle drejes mod nord klokken 22."
      ],
      reading: [
        {
          level: "På linjerne",
          prompt: "Hvad manglede radioen?",
          options: ["En antenne", "Et batteri", "En knap"],
          correct: 1,
          hint: "Se på sætningen efter fundet under arbejdsbordet."
        },
        {
          level: "Mellem linjerne",
          prompt: "Hvorfor er jordsporene mærkelige?",
          options: ["De er friske", "De ender ved en skjult besked i stedet for døren", "De er inde i et drivhus"],
          correct: 1,
          hint: "Følg sporene helt til deres slutpunkt."
        },
        {
          level: "Bag linjerne",
          prompt: "Hvad var sporenes sandsynlige funktion?",
          options: ["At lede Emil til potten", "At skjule en stjålet plante", "At vise vej til færgen"],
          correct: 0,
          hint: "Hvilket fund ligger præcis dér, hvor sporene ender?"
        }
      ],
      combine: {
        left: "Emil fandt radioen.",
        right: "Radioen manglede et batteri.",
        options: [
          "Emil fandt radioen, men den manglede et batteri.",
          "Emil fandt radioen, fordi den manglede et batteri.",
          "Emil fandt radioen den manglede et batteri."
        ],
        correct: 0,
        why: [
          "Oplysning 2 begrænser det håb, som oplysning 1 skaber",
          "Oplysning 2 forklarer, hvem Emil er",
          "Oplysning 2 sker før oplysning 1"
        ],
        whyCorrect: 0
      },
      clues: [
        {
          slot: "retning",
          value: "nord",
          prompt: "Placér retningen fra kortet.",
          options: ["Vælg felt", "Retning · nord", "Tal · 314", "Tidspunkt · 21"]
        },
        {
          slot: "tidspunkt",
          value: "22",
          prompt: "Placér klokkeslættet fra beskeden.",
          options: ["Vælg felt", "Tidspunkt · 22", "Retning · syd", "Tal · 214"]
        }
      ],
      transfer: {
        prompt: "Skriv 3–4 sætninger som et kort notat fra drivhuset. Beskriv først et fund, og forklar derefter, hvorfor det kan være vigtigt. Brug men, fordi eller derfor.",
        minSentences: 3,
        maxSentences: 4,
        minParagraphs: 1,
        maxParagraphs: 2,
        reflection: "Hvilket forbindelsesord valgte du, og hvilket forhold viser det?"
      },
      publishLabel: "Send undersøgelsesnotatet"
    },
    {
      id: "taarnet",
      number: 3,
      title: "Natsignalet",
      world: "Radiotårn under storm",
      textType: "Beredskabsmeddelelse",
      dek: "Alle spor samles. En sidste korrekt tekst kan tænde fyret.",
      focus: "Startkomma, helsætninger, opremsning og afsnit efter funktion.",
      rawText: "stormen ramte radiotårnet da amina nåede toppen skærmen blinkede og en tæller viste 314 hun kunne sende én besked men hun måtte vælge ordene præcist på bordet lå færgebilletten kortet fra drivhuset og en gammel avis hvis sporene blev samlet i den rigtige rækkefølge afslørede de signalets afsender afsenderen var ikke en fjende det var fyrpasseren som havde gemt øens evakueringskode",
      variants: [
        "Stormen ramte radiotårnet, da Amina nåede toppen. Skærmen blinkede, og en tæller viste 314. Hun kunne sende én besked, men hun måtte vælge ordene præcist.\n\nPå bordet lå færgebilletten, kortet fra drivhuset og en gammel avis. Hvis sporene blev samlet i den rigtige rækkefølge, afslørede de signalets afsender. Afsenderen var ikke en fjende. Det var fyrpasseren, som havde gemt øens evakueringskode.",
        "Stormen ramte radiotårnet, da Amina nåede toppen. Skærmen blinkede, og en tæller viste 314. Hun kunne sende én besked, men hun måtte vælge ordene præcist.\n\nPå bordet lå færgebilletten, kortet fra drivhuset og en gammel avis. Hvis sporene blev samlet i den rigtige rækkefølge, afslørede de signalets afsender.\n\nAfsenderen var ikke en fjende. Det var fyrpasseren, som havde gemt øens evakueringskode."
      ],
      reading: [
        {
          level: "På linjerne",
          prompt: "Hvilke tre genstande lå på bordet?",
          options: [
            "Billetten, kortet og en gammel avis",
            "Radioen, potten og et batteri",
            "Billetten, en lampe og en nøgle"
          ],
          correct: 0,
          hint: "Find opremsningen i tekstens andet afsnit."
        },
        {
          level: "Mellem linjerne",
          prompt: "Hvorfor må Amina samle sporene først?",
          options: ["De giver hver sin del af indstillingen", "Hun har glemt koden", "Avisen er skrevet med usynligt blæk"],
          correct: 0,
          hint: "Se på felterne i sporkortet: Hvad mangler ét enkelt spor?"
        },
        {
          level: "Bag linjerne",
          prompt: "Hvad ændrer afsløringen om fyrpasseren?",
          options: ["Signalet er hjælp, ikke en trussel", "Fyrpasseren stjal færgen", "Stormen er opdigtet"],
          correct: 0,
          hint: "Overvej formålet med en evakueringskode."
        }
      ],
      combine: {
        left: "Amina sendte koden.",
        right: "Fyret tændte.",
        options: [
          "Da Amina sendte koden, tændte fyret.",
          "Amina sendte koden fyret tændte.",
          "Fordi Amina sendte koden og fyret."
        ],
        correct: 0,
        why: [
          "Da viser tydeligt, hvornår fyret tændte",
          "Da viser en modsætning",
          "Da gør de to sætninger uafhængige"
        ],
        whyCorrect: 0
      },
      clues: [],
      escape: {
        fields: [
          { key: "tal", label: "Tal", options: ["214", "314", "341"], correct: "314" },
          { key: "retning", label: "Retning", options: ["syd", "nord", "øst"], correct: "nord" },
          { key: "tidspunkt", label: "Tidspunkt", options: ["21", "22", "23"], correct: "22" }
        ]
      },
      transfer: {
        prompt: "Skriv 4–6 sætninger i præcis to afsnit. Første afsnit skal præsentere to spor. Andet afsnit skal forklare din konklusion og en handling, som personen bør foretage.",
        minSentences: 4,
        maxSentences: 6,
        minParagraphs: 2,
        maxParagraphs: 2,
        reflection: "Hvorfor begynder dit andet afsnit netop dér?"
      },
      publishLabel: "Udsend beredskabsmeddelelsen"
    }
  ];

  return {
    schemaVersion: 1,
    contentVersion: "2026-12-beta-1",
    clueSlots: [
      { key: "tal", label: "Tal" },
      { key: "retning", label: "Retning" },
      { key: "tidspunkt", label: "Tidspunkt" }
    ],
    quests
  };
});
