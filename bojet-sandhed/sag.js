/* Bøjet sandhed – sag 1: "Fem nætter på Ulveborg".
   Hvert udsagn har en REN form og en RØBENDE form ({ren|røb}). Motoren vælger ulven tilfældigt, så enhver figur kan
   være ulven. "fri" er forklaringen, hvis figuren var uskyldig og alligevel brugte den røbende form.
   type: best = bestemthed · pron = stedord · tal = ental/flertal · tid = datid/førdatid · pas = aktiv/passiv */
(function (root) {
"use strict";
const FIGURER = [
  { id: "munken", navn: "Munken", farve: "#b99a5b" },
  { id: "smeden", navn: "Smeden", farve: "#c4633a" },
  { id: "kokken", navn: "Kokken", farve: "#8fa65a" },
  { id: "vaeveren", navn: "Væveren", farve: "#a870b0" },
  { id: "jaegeren", navn: "Jægeren", farve: "#4f9a86" },
  { id: "vagten", navn: "Vagten", farve: "#6f8fc9" }
];

/* den, eleven ER: hver spiller har sin egen person og sin egen plads ved det runde bord */
const PERSONER = [
  { navn: "Novicen", farve: "#d9c27a", hvem: "Du er ny på borgen og lægger mærke til alt." },
  { navn: "Skriveren", farve: "#d98a5a", hvem: "Du skriver alt ned, der bliver sagt på borgen." },
  { navn: "Klokkeren", farve: "#8fb7d9", hvem: "Du ringer med klokken og hører alle lyde." },
  { navn: "Urtesamleren", farve: "#8fc48a", hvem: "Du samler urter og kender alle stier omkring borgen." },
  { navn: "Budbringeren", farve: "#c79bd6", hvem: "Du løber med breve og kender alle på borgen." }
];

const TYPER = {
  best: { navn: "Bestemt og ubestemt form", kort: "en/et eller endelsen -en/-et", roeber: "Vidnet taler om noget bestemt, som ingen har fortalt os om.",
    ok: f => `”${f}” er bestemt form. Den bruger man om noget kendt. Men ingen har fortalt os om det.`,
    nej: f => `”${f}” er ubestemt form. Den viser ikke, at vidnet kender tingen i forvejen.` },
  pron: { navn: "Stedord", kort: "jeg/vi, mig/os, min/vores", roeber: "Vidnet var ikke alene.",
    ok: f => `”${f}” er flertal. Vidnet taler om sig selv og mindst én mere.`,
    nej: f => `”${f}” er ental. Det passer med, at vidnet var alene.` },
  tal: { navn: "Ental og flertal", kort: "én eller flere", roeber: "Vidnet taler om flere, men vi andre kender kun til én.",
    ok: f => `”${f}” er flertal. Men vi andre har kun hørt om én.`,
    nej: f => `”${f}” er ental. Det passer med det, alle ved.` },
  tid: { navn: "Datid og førdatid", kort: "gik eller var gået", roeber: "Det var allerede sket, før porten smækkede.",
    ok: f => `”${f}” er førdatid. Det skete altså, før porten smækkede. Men vidnet har sagt, at det stadig var i gården.`,
    nej: f => `”${f}” er datid. Det skete, da porten smækkede, og passer med det, alle ved.` },
  pas: { navn: "Aktiv og passiv", kort: "jeg gjorde det eller det blev gjort", roeber: "Vidnet siger ikke, hvem der gjorde det.",
    ok: f => `”${f}” er passiv. Vi får at vide, hvad der skete, men ikke hvem der gjorde det.`,
    nej: f => `”${f}” er aktiv. Vidnet siger ligeud, hvem der gjorde det.` }
};

const NAETTER = [
  { rum: "Kapellet", laer: "best",
    haendelse: "Døren til kapellet står åben. Noget er stjålet i nat.",
    ved: ["Noget er stjålet. Abbeden har ikke sagt hvad.", "Kapellet er fuldt af bægre, nøgler og bøger.", "Vidnerne har ikke fortalt noget endnu.", "Alle kender borgens steder: porten, trappen, døren og alteret."],
    hjaelp: ["en stemme → stemmen", "et bæger → bægeret"],
    hjaelpTekst: "Ubestemt form bruger man om noget nyt. Bestemt form bruger man om noget, der er kendt.",
    udsagn: {
      munken: { s: "I nat hørte jeg {en stemme|stemmen} ved alteret.", fri: "Munken havde hørt den samme stemme aftenen før." },
      smeden: { s: "Jeg så {en skygge|skyggen} ved døren.", fri: "Smeden havde set den samme skygge aftenen før." },
      kokken: { s: "Mon tyven tog {et bæger|bægeret}?", fri: "Kokken havde selv talt bægrene om morgenen. Ét manglede." },
      vaeveren: { s: "Jeg fandt {en nøgle|nøglen} på trappen.", fri: "Væveren havde selv tabt sin nøgle dagen før." },
      jaegeren: { s: "Jeg fulgte {et spor|sporet} i sneen.", fri: "Jægeren havde fundet det samme spor om eftermiddagen." },
      vagten: { s: "Ved midnat fandt jeg {en kappe|kappen} ved porten.", fri: "Vagten havde set den samme kappe dér om dagen." }
    } },
  { rum: "Køkkenet", laer: "pron",
    haendelse: "Køkkendrengen er forsvundet. Nogen fulgtes med ham ud i mørket.",
    ved: ["Køkkendrengen er væk. Nogen fulgtes med ham.", "Ingen har fortalt, at de var sammen med andre."],
    hjaelp: ["jeg → vi", "mig → os", "min → vores"],
    hjaelpTekst: "Jeg, mig og min handler om én person. Vi, os og vores handler om flere.",
    udsagn: {
      munken: { s: "Hele natten sad {jeg|vi} i kapellet.", fri: "En anden munk sad sammen med Munken i kapellet." },
      smeden: { s: "Da det blev koldt, gik {jeg|vi} ind i smedjen.", fri: "Smedens lærling var med i smedjen." },
      kokken: { type: "best", s: "Jeg fandt {en hue|huen} på gulvet i køkkenet.", fri: "Kokken havde set den samme hue dagen før." },
      vaeveren: { s: "Stormen holdt {mig vågen|os vågne}.", fri: "Væverens mor var hos Væveren hele natten." },
      jaegeren: { s: "I skoven gik {min|vores} lygte ud.", fri: "Jægerens bror var med i skoven." },
      vagten: { s: "Ingen gik forbi {mig|os} ved porten.", fri: "En ny vagt stod sammen med Vagten for at lære arbejdet." }
    } },
  { rum: "Tårnet", laer: "tal",
    haendelse: "Et hyl lød fra tårnet. Abbeden fandt et knust vindue og et fodspor på trappen.",
    ved: ["Alle hørte ét hyl.", "Abbeden har fortalt om ét knust vindue.", "Abbeden har fortalt om ét fodspor på trappen.", "Ingen har fortalt, at de var sammen med andre."],
    hjaelp: ["hylet → hylene", "vinduet → vinduerne", "fodsporet → fodsporene"],
    hjaelpTekst: "Endelsen viser, om der er én eller flere.",
    udsagn: {
      munken: { s: "{Hylet|Hylene} vækkede mig.", fri: "Munken bor under tårnet. Dér gav hylet ekko, så det lød som flere." },
      smeden: { s: "Jeg kan reparere {vinduet|vinduerne} i morgen.", fri: "Abbeden havde vist Smeden, at to vinduer var knust." },
      kokken: { s: "Jeg vaskede {fodsporet|fodsporene} væk i morges.", fri: "Kokken vaskede hele trappen. Abbeden så kun det øverste trin." },
      vaeveren: { s: "Stormen knuste nok {vinduet|vinduerne}.", fri: "Væveren kan se tårnet fra sin stue. To vinduer var knust." },
      jaegeren: { s: "{Fodsporet|Fodsporene} må komme fra et dyr.", fri: "Abbeden havde bedt Jægeren om at undersøge hele trappen. Dér var flere spor." },
      vagten: { type: "pron", s: "Ude ved porten hørte {jeg|vi} et hyl.", fri: "En ny vagt stod sammen med Vagten ved porten." }
    } },
  { rum: "Porten", laer: "tid",
    haendelse: "Porten smækkede ved midnat. Nogen er løbet ud i sneen.",
    ved: ["Porten smækkede ved midnat.", "Alle seks har sagt, at de stadig var i gården, da porten smækkede.", "Abbeden har fortalt om ét spor uden for porten."],
    hjaelp: ["gik jeg → var jeg gået", "løb jeg → var jeg løbet"],
    hjaelpTekst: "Datid fortæller, hvad der skete. Førdatid (havde eller var + kort tillægsform) fortæller, hvad der allerede var sket.",
    udsagn: {
      munken: { s: "Da porten smækkede, {gik jeg|var jeg gået} ind i kapellet.", fri: "Munken tog fejl af tiden. Abbeden mødte Munken i kapellet før midnat." },
      smeden: { s: "Da porten smækkede, {løb jeg|var jeg løbet} hjem til smedjen.", fri: "Smeden tog fejl af tiden. Smedens lærling så ham i smedjen før midnat." },
      kokken: { s: "Da porten smækkede, {skyndte jeg mig|havde jeg skyndt mig} ind i køkkenet.", fri: "Kokken tog fejl af tiden. En tjener fik suppe i køkkenet af Kokken før midnat." },
      vaeveren: { s: "Da porten smækkede, {gik jeg|var jeg gået} op i vævestuen.", fri: "Væveren tog fejl af tiden. En tjener så Væveren i vævestuen før midnat." },
      jaegeren: { type: "tal", s: "I morges så jeg {sporet|sporene} uden for porten.", fri: "Jægeren gik hele vejen rundt om borgen. Dér var flere spor." },
      vagten: { s: "Da porten smækkede, {satte jeg mig|havde jeg sat mig} ind i vagtstuen.", fri: "Vagten tog fejl af tiden. En ny vagt så Vagten i vagtstuen før midnat." }
    } },
  { rum: "Kælderen", laer: "pas",
    haendelse: "Køkkendrengen er fundet! Han sov trygt i kælderen. Alle seks har været dernede.",
    ved: ["Ingen har fortalt, at de fulgtes med andre derned.", "Kælderen har mange døre. Ingen har sagt, hvor drengen lå.", "Abbeden har fortalt om én nøgle på gulvet.", "Alle kender låsen, faklen og tønderne i kælderen.", "Abbeden vil vide, hvem der gjorde hvad."],
    hjaelp: ["Jeg åbnede låsen → Låsen blev åbnet", "Jeg slukkede faklen → Faklen blev slukket"],
    hjaelpTekst: "I aktiv kan man se, hvem der gør det. I passiv kan man skjule det.",
    udsagn: {
      munken: { type: "pron", s: "I kælderen tændte {jeg|vi} et lys.", fri: "En anden munk gik med Munken ned i kælderen." },
      smeden: { type: "pas", s: "{Jeg åbnede låsen|Låsen blev åbnet}, og så gik jeg hjem.", fri: "Abbeden havde selv bedt Smeden om at åbne låsen." },
      kokken: { type: "pas", s: "{Jeg flyttede tønderne|Tønderne blev flyttet}, og bagefter lavede jeg mad.", fri: "To tjenere fortæller, at de flyttede tønderne for Kokken." },
      vaeveren: { type: "best", s: "Jeg ledte bag {en dør|døren}, men fandt ingen.", fri: "Abbeden havde bedt Væveren om at lede bag en bestemt dør." },
      jaegeren: { type: "tal", s: "Jeg har ikke rørt {nøglen|nøglerne} på gulvet.", fri: "Abbeden havde vist Jægeren, at der lå to nøgler." },
      vagten: { type: "pas", s: "{Jeg slukkede faklen|Faklen blev slukket}, og så gik jeg op igen.", fri: "Det var vinden, der slukkede faklen." }
    } }
];

/* Seglet: bøj ordet for at åbne brevet. s = sætning med hul, eller k = krav til formen */
const SEGL = [
  [ { o: "et bæger", k: "bestemt form, ental", a: ["bægeret", "bægret"] }, { o: "en bog", k: "bestemt form, flertal", a: ["bøgerne"] }, { o: "en nøgle", k: "bestemt form, flertal", a: ["nøglerne"] }, { o: "et alter", k: "bestemt form, ental", a: ["alteret", "altret"] }, { o: "en mand", k: "bestemt form, flertal", a: ["mændene"] }, { o: "et vindue", k: "bestemt form, ental", a: ["vinduet"] }, { o: "en hånd", k: "bestemt form, flertal", a: ["hænderne"] }, { o: "et barn", k: "bestemt form, flertal", a: ["børnene"] } ],
  [ { o: "jeg", s: "Abbeden så ___ på trappen.", a: ["mig"] }, { o: "du", s: "Er det ___ kappe?", a: ["din"] }, { o: "vi", s: "Han gav ___ en nøgle.", a: ["os"] }, { o: "de", s: "Vagterne ledte efter ___ lygte.", a: ["deres"] }, { o: "han", s: "Jeg mødte ___ på trappen.", a: ["ham"] }, { o: "hun", s: "Kokken tog sin kappe. Det var ikke min kappe, men ___.", a: ["hendes"] }, { o: "I", s: "Jeg så ___ begge to i gården.", a: ["jer"] }, { o: "vi", s: "Vi bor her. Det er ___ borg.", a: ["vores", "vor"] } ],
  [ { o: "en ulv", k: "ubestemt form, flertal", a: ["ulve"] }, { o: "et spor", k: "ubestemt form, flertal", a: ["spor"] }, { o: "en nat", k: "ubestemt form, flertal", a: ["nætter"] }, { o: "et tårn", k: "ubestemt form, flertal", a: ["tårne"] }, { o: "en fod", k: "ubestemt form, flertal", a: ["fødder"] }, { o: "en tand", k: "ubestemt form, flertal", a: ["tænder"] }, { o: "en klo", k: "ubestemt form, flertal", a: ["kløer"] }, { o: "et hyl", k: "ubestemt form, flertal", a: ["hyl"] } ],
  [ { o: "at lyve", k: "datid", a: ["løj"] }, { o: "at løbe", k: "datid", a: ["løb"] }, { o: "at flygte", k: "datid", a: ["flygtede"] }, { o: "at bide", k: "datid", a: ["bed"] }, { o: "at tage", k: "førdatid (to ord)", a: ["havde taget"] }, { o: "at skrive", k: "førdatid (to ord)", a: ["havde skrevet"] }, { o: "at komme", k: "førdatid (to ord)", a: ["var kommet"] }, { o: "at stjæle", k: "førdatid (to ord)", a: ["havde stjålet"] } ],
  [ { o: "at låse", s: "Smeden låste porten. Porten blev ___.", a: ["låst", "låset"] }, { o: "at tænde", s: "Munken tændte lyset. Lyset blev ___.", a: ["tændt"] }, { o: "at skrive", s: "Abbeden skrev brevet. Brevet blev ___.", a: ["skrevet"] }, { o: "at finde", s: "Vagten fandt drengen. Drengen blev ___.", a: ["fundet"] }, { o: "at binde", s: "Jægeren bandt rebet. Rebet blev ___.", a: ["bundet"] }, { o: "at skjule", s: "Ulven skjulte sporet. Sporet blev ___.", a: ["skjult"] }, { o: "at stjæle", s: "Nogen stjal bægeret. Bægeret blev ___.", a: ["stjålet"] }, { o: "at bryde", s: "Kokken brød seglet. Seglet blev ___.", a: ["brudt"] } ]
];

/* Ulverollen: eleven ER ulven (Smeden) og skal svare uden at røbe sig.
   ok = sikre svar · roeb = svar, der røber (med Abbedens reaktion) */
const ULV = [
  { rum: "Kapellet", ved: ["Noget er stjålet. Abbeden har ikke sagt hvad.", "Kapellet er fuldt af bægre, nøgler og bøger."],
    hemmelig: "Du stjal et bæger. På vej ud tabte du en nøgle på trappen.",
    sp: [
      { q: "Hvad tror du, der er stjålet?", s: "Måske ___, hvem ved?", o: "bæger", ok: ["et bæger", "bægre", "bægere", "nogle bægre", "nogle bægere", "et af bægrene", "et af bægerne"], roeb: ["bægeret", "bægret", "bægrene", "bægerne", "bægerene"], r: "Bægeret? Hvilket bæger? Jeg har ikke sagt, at der mangler et bæger." },
      { q: "Er der noget, vi skal lede efter?", s: "Tyven kan jo have tabt ___.", o: "nøgle", ok: ["en nøgle", "nøgler", "nogle nøgler", "sin nøgle"], roeb: ["nøglen", "nøglen på trappen", "en nøgle på trappen"], r: "Nøglen? Så ved du, at der er tabt en bestemt nøgle." },
      { q: "Abbeden lægger en bog på bordet foran dig. »Hvad har du rørt ved?«", s: "Jeg har kun rørt ved ___, der ligger her.", o: "bog", ok: ["bogen", "den bog", "denne bog", "den her bog"], roeb: ["en bog"], r: "En bog? Den ligger lige foran dig. Hvorfor lader du, som om du ikke kender den?" }
    ] },
  { rum: "Køkkenet", ved: ["Køkkendrengen er væk. Nogen fulgtes med ham.", "Du har sagt, at du var alene hele natten."],
    hemmelig: "Du fulgtes med køkkendrengen ud i mørket.",
    sp: [
      { q: "Hvor var du i nat?", s: "I nat sad ___ i smedjen.", o: "jeg eller vi", ok: ["jeg"], roeb: ["vi"], r: "Vi? Du sagde, at du var alene." },
      { q: "Var der nogen, der så dig?", s: "Nej, ingen så ___.", o: "jeg eller vi", ok: ["mig"], roeb: ["os"], r: "Os? Hvem var sammen med dig?" },
      { q: "Hvis lygte hænger i smedjen?", s: "Det er ___ lygte.", o: "jeg eller vi", ok: ["min"], roeb: ["vores", "vor"], r: "Vores? Hvem deler du lygte med?" }
    ] },
  { rum: "Tårnet", ved: ["Alle hørte ét hyl.", "Abbeden har fortalt om ét knust vindue."],
    hemmelig: "Du hylede to gange og knuste to vinduer.",
    sp: [
      { q: "Hvad vækkede dig i nat?", s: "Det var ___, der vækkede mig.", o: "hyl", ok: ["hylet", "et hyl", "det hyl", "det ene hyl"], roeb: ["hylene", "to hyl", "de to hyl", "flere hyl", "nogle hyl"], r: "Var der flere? Vi andre hørte kun ét hyl." },
      { q: "Kan du reparere skaden?", s: "Ja, jeg sætter nyt glas i ___.", o: "vindue", ok: ["vinduet", "det knuste vindue", "det vindue"], roeb: ["vinduerne", "to vinduer", "de to vinduer", "begge vinduer", "de knuste vinduer", "vinduer"], r: "Er der flere? Jeg har kun fortalt om ét vindue." },
      { q: "Abbeden peger på to fodspor i støvet. »Hvad siger du til dem?«", s: "Jeg har aldrig set ___ før.", o: "fodspor", ok: ["fodsporene", "de fodspor", "de to fodspor", "de her fodspor", "disse fodspor"], roeb: ["fodsporet", "det fodspor"], r: "Kun det ene? Så har du altså set det andet før." }
    ] },
  { rum: "Porten", ved: ["Porten smækkede ved midnat.", "Du har sagt, at du stadig var i gården, da porten smækkede."],
    hemmelig: "Du var løbet, længe før porten smækkede.",
    sp: [
      { q: "Hvad gjorde du ved midnat?", s: "Da porten smækkede, ___ hjem.", o: "jeg + at gå", ok: ["gik jeg"], roeb: ["var jeg gået"], r: "Var gået? Så var du slet ikke i gården ved midnat." },
      { q: "Smedjen var mørk hele aftenen. Hvorfor så ingen lys?", s: "Da jeg kom hjem, ___ ud.", o: "ilden + at gå", ok: ["var ilden gået"], roeb: ["gik ilden"], r: "Så brændte ilden, da du kom? Men smedjen var mørk hele aftenen." },
      { q: "Vagten så dig uden kappe, lige før porten smækkede. Passer det?", s: "Ja. Først da porten smækkede, ___ kappen på.", o: "jeg + at tage", ok: ["tog jeg"], roeb: ["havde jeg taget"], r: "Havde du allerede taget den på? Vagten så dig uden kappe." }
    ] },
  { rum: "Kælderen", ved: ["Køkkendrengen er fundet i kælderen.", "Kælderen har mange døre. Ingen har sagt, hvor drengen lå.", "Du siger, at du gik derned alene.", "Abbeden vil vide, hvem der gjorde hvad."],
    hemmelig: "Du gemte drengen bag en af dørene.",
    sp: [
      { q: "Hvem låste smedjen i aftes?", s: "___ klokken ti.", o: "jeg, smedjen + at låse", ok: ["jeg låste smedjen", "jeg låsede smedjen", "smedjen blev låst af mig", "smedjen blev låset af mig"], roeb: ["smedjen blev låst", "smedjen blev låset", "smedjen låstes", "smedjen var låst"], r: "Blev låst? Af hvem? Du skjuler, hvem der gjorde det." },
      { q: "Gik du alene ned ad trappen?", s: "Ja, ingen fulgtes med ___.", o: "jeg eller vi", ok: ["mig"], roeb: ["os"], r: "Os? Du siger jo, at du gik derned alene." },
      { q: "Hvordan ledte du efter drengen?", s: "Jeg åbnede ___ og kiggede ind.", o: "dør", ok: ["en dør", "dørene", "alle dørene", "alle døre", "hver dør", "flere døre", "nogle døre", "en af dørene", "døre", "de første døre"], roeb: ["døren", "den dør"], r: "Døren? Der er mange døre. Hvordan vidste du, hvilken det var?" }
    ] }
];
/* det, ulven gjorde – bruges, når eleverne skriver tilståelsen */
const SANDHED = ["Ulven stjal et bæger i kapellet.", "Ulven fulgtes med køkkendrengen ud i mørket.", "Ulven hylede to gange og knuste to vinduer.", "Ulven var løbet, længe før porten smækkede.", "Ulven havde gemt drengen bag en af dørene i kælderen."];
const api = { FIGURER, PERSONER, TYPER, NAETTER, SEGL, ULV, SANDHED, titel: "Fem nætter på Ulveborg" };
if (typeof module !== "undefined") module.exports = api; else root.SAG = api;
})(typeof self !== "undefined" ? self : this);
