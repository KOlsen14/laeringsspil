/* Unit-test af mellemrumsmotoren mod HELE banken + tekstretteren.
   Kør: node test/test_motor.js  (fra udvikling/redaktionen) */
const fs = require("fs"), path = require("path");
const M = require("../motor.js");
const BANK = path.join(__dirname, "..", "bank");
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log("FEJL:", msg); } };

/* samme valg af filer som build.py: godkendt_X.json foran X_bank.json */
function loadBank() {
  const out = [];
  for (const f of fs.readdirSync(BANK)) {
    const m = f.match(/^([A-Z])_bank\.json$/); if (!m) continue;
    const g = path.join(BANK, "godkendt_" + m[1] + ".json");
    out.push(...JSON.parse(fs.readFileSync(fs.existsSync(g) ? g : path.join(BANK, f), "utf8")));
  }
  const h = path.join(BANK, "historie.json");
  if (fs.existsSync(h)) { const H = JSON.parse(fs.readFileSync(h, "utf8")); for (const k of H.kapitler || []) for (const s of k.spor || []) if (s.tekst) out.push(Object.assign({type: M.TYPE[s.bane]}, s)); }
  return out;
}
const bank = loadBank(), nm = M.names(bank);
let n = {klik: 0, stort: 0, afsnit: 0, vaelg: 0};
for (const o of bank) {
  const m = M.parse(o, nm); n[m.type]++;
  if (m.type === "vaelg") { ok(o.svar && o.svar.includes(o.facit) && new Set(o.svar).size === 3, o.id + ": vælg skal have facit blandt 3 forskellige svar"); continue; }
  /* ingen fjernede tegn i det, eleven ser */
  const vis = m.words.map((w, i) => M.shown(m, M.blank(m), i)).join(" ");
  if (m.type === "klik") {
    if (o.bane === "R1") ok(!/[.?!]/.test(vis), o.id + ": R1 viser et slutpunktum: " + vis);
    else ok(!vis.includes(","), o.id + ": viser komma: " + vis);
    ok(!vis.includes("(,)"), o.id + ": viser (,)");
  }
  if (m.type === "stort") ok(!/\p{Lu}/u.test(vis), o.id + ": R7 viser stort bogstav: " + vis);
  if (m.type === "afsnit") ok(!vis.includes("¶"), o.id + ": R8 viser ¶");
  const f1 = M.facit(m, 1), f0 = M.facit(m, 0);
  ok(m.needed >= 1, o.id + ": har intet påkrævet tegn (kan klares uden at arbejde)");
  ok(M.grade(m, f1, 1).ok, o.id + ": facit (med startkomma) giver ikke rigtigt");
  ok(M.grade(m, f0, 0).ok, o.id + ": facit (uden startkomma) giver ikke rigtigt");
  ok(M.grade(m, f1, 1).unlocked && M.grade(m, f0, 0).unlocked, o.id + ": facit låser ikke Aflever op");
  if (o.bane === "R4") { ok(!M.grade(m, f1).unlocked, o.id + ": R4 er låst, før systemet er valgt"); ok(!M.grade(m, f1, 0).ok || !m.gaps.some(g => g.opt), o.id + ": R4 med komma, når 'uden' er valgt, er rigtigt"); }
  /* facit vist = original tekst (R1/R2–R5/R7) */
  if (m.type !== "afsnit") {
    const shownF = m.words.map((w, i) => M.shown(m, f1, i) + (m.type === "klik" ? f1[i] : "")).join(" ");
    ok(shownF === o.tekst.replace(/\(,\)/g, ","), o.id + ": facit vist ≠ tekst\n  " + shownF + "\n  " + o.tekst);
  }
  /* fjern ét påkrævet tegn → forkert */
  if (m.type === "klik") m.gaps.forEach((g, i) => { if (g.click && !g.opt && g.req) { const a = f1.slice(); a[i] = ""; ok(!M.grade(m, a, 1).ok, o.id + ": uden tegn nr. " + i + " er stadig rigtigt"); } });
  if (o.bane === "R4") m.gaps.forEach((g, i) => { if (g.opt) { const a = f1.slice(); a[i] = ""; ok(!M.grade(m, a, 1).ok, o.id + ": R4 'med' uden startkomma nr. " + i + " er rigtigt"); } });
  if (m.type === "stort") m.words.forEach((w, i) => { if (w.req) { const a = f1.slice(); a[i] = false; ok(!M.grade(m, a).ok, o.id + ": uden stort i ord " + i); } });
  if (m.type === "afsnit") m.gaps.forEach((g, i) => { if (g.req) { const a = f1.slice(); a[i] = false; ok(!M.grade(m, a).ok, o.id + ": uden ¶ " + i); } });
  /* klik: alle påkrævede gaps kan klikkes */
  if (m.type === "klik") m.gaps.forEach((g, i) => { if (g.req) ok(g.click, o.id + ": påkrævet tegn i mellemrum, der ikke kan klikkes (" + i + ")"); });
  /* blandet startkomma = forkert */
  if (m.type === "klik") { const op = m.gaps.map((g, i) => g.opt ? i : -1).filter(i => i >= 0); if (op.length >= 2) { const a = f1.slice(); a[op[0]] = ""; const r = M.grade(m, a); if (o.bane === "R4") ok(!r.ok && r.res.includes("system"), o.id + ": blandet startkomma er ikke forkert i R4"); else ok(r.ok, o.id + ": blandet valgfrit komma straffes uden for R4"); } }
  /* tom besvarelse er låst – også i R4 med 'uden startkomma' valgt */
  ok(!M.grade(m, M.blank(m), 0).unlocked && !M.grade(m, M.blank(m), 1).unlocked, o.id + ": tom besvarelse er ikke låst");
}
console.log("Bank:", bank.length, "opgaver", JSON.stringify(n));

/* splejs-forklaring i R1 */
{ const m = M.parse({bane: "R1", type: "klik", tekst: "Vi kom for sent. Bussen var kørt."}, nm); const a = M.facit(m); a[3] = ","; const r = M.grade(m, a); ok(r.res[3] === "splejs", "komma i stedet for punktum → splejs"); ok(M.shown(m, a, 4) === "bussen", "R1: lille bogstav uden punktum"); ok(M.shown(m, M.facit(m), 4) === "Bussen", "R1: stort efter punktum"); }

/* trykfejl-jagt: fejlen laves ved at fjerne et tegn/stort bogstav – aldrig komma mellem helsætninger */
for (const b of ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10"]) for (let seed = 1; seed <= 40; seed++) {
  let s = seed * 7919; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const t = M.trykfejl(bank, b, rnd);
  ok(t && t.svar.length === 3 && t.svar.includes(t.facit) && new Set(t.svar).size === 3, "trykfejl " + b);
  if (t && t.bane === "R1") ok(!t.svar.some(x => x.includes(",")), "trykfejl R1 indeholder komma: " + t.facit);
}
ok(!nm.has("I"), "'I' er ikke et navn (R1 afslører ikke sætningsstart)");
/* R3: blandet valgfrit komma er ikke forkert */
{ const m = M.parse({bane: "R3", type: "klik", tekst: "Hunden(,) der fandt bolden, løb hjem. Mor sagde(,) at den var træt."}, nm); const a = M.facit(m, 1); a[m.gaps.findIndex(g => g.opt)] = ""; ok(M.grade(m, a).ok, "R3 straffer ikke blandet startkomma"); }

/* ---------- tekstretteren: rigtige sætninger skal være umarkerede, forkerte skal markeres ---------- */
const T = [
  // [bane, tekst, skal markeres?]
  ["R1", "Vi kom for sent. Bussen var kørt.", false],
  ["R1", "Vi kom for sent, bussen var kørt.", false],               // intet pronomen – heuristikken spørger ikke (hellere for lidt)
  ["R1", "Vi trænede længe, vi var helt trætte bagefter.", true],
  ["R1", "Da vi kom hjem, var der mørkt.", false],
  ["R1", "Hun sagde, han ville komme.", false],
  ["R1", "Træningen er aflyst. vi ses på torsdag.", true],
  ["R1", "træningen er aflyst.", true],
  ["R1", "Træningen er aflyst", true],
  ["R1", "Kommer du i morgen?", false],
  ["R1", "Jeg glæder mig, men jeg er også nervøs.", false],
  ["R2", "Vi spiste, og så gik vi hjem.", false],
  ["R2", "Hun scorede og vi vandt kampen.", true],
  ["R2", "Hun købte en is og spiste den.", false],
  ["R2", "Det regnede men vi gik en tur.", true],
  ["R2", "Det regnede, men vi gik en tur.", false],
  ["R2", "Jeg så hunden og de små katte.", false],
  ["R3", "Da vi kom hjem, var der mørkt.", false],
  ["R3", "Hvis det regner bliver vi inde.", true],
  ["R3", "Når Sara kommer skal vi spise.", true],
  ["R3", "Efter skole gik vi hjem til mig.", false],
  ["R3", "Da var det for sent at nå bussen.", false],
  ["R3", "Vi bliver inde, hvis det regner.", false],
  ["R4", "Hun siger, at det regner. Han tror, at det klarer op.", false],
  ["R4", "Hun siger at det regner. Han tror at det klarer op.", false],
  ["R4", "Hun siger, at det regner. Han tror at det klarer op.", true],
  ["R5", "Nej, det gør jeg ikke.", false],
  ["R5", "Nej det gør jeg ikke.", true],
  ["R5", "Ja tak, det vil jeg gerne.", false],
  ["R6", "\"Jeg kommer nu,\" sagde hun.", false],
  ["R6", "\"Jeg kommer nu.\" sagde hun.", true],
  ["R6", "\"Jeg kommer nu\" sagde hun.", true],
  ["R6", "Hun sagde: \"Jeg kommer nu.\"", false],
  ["R6", "Hun sagde \"Jeg kommer nu.\"", true],
  ["R6", "\"Kommer du?\" spurgte hun.", false],
  ["R6", "\"Kommer du?\" Spurgte hun.", true],
  ["R6", "\"Jeg kommer nu\", sagde hun.", true],
  ["R7", "Vi tager til Vejle på mandag.", false],
  ["R7", "Vi tager til Vejle på Mandag.", true],
  ["R7", "I juli rejser vi til Italien.", false],
  ["R8", "Det var mandag. Vi gik i skole.\n\nOm aftenen spillede vi bold.", false],
  ["R8", "Det var mandag. Vi gik i skole. Om aftenen spillede vi bold.", true],
  ["R9", "Vi optog hele aftenen, men lyden var dårlig.", false],
  ["R10", "Nu skal vi spise, mormor.", false],
  ["R1+R2", "Jeg løb hurtigt, og jeg nåede bussen. Bagefter var jeg træt.", false],
  ["R1+R2", "Jeg løb hurtigt og jeg nåede bussen, jeg var træt bagefter.", true]
];
/* reviewerens 22 elevsætninger: 'ok' må ikke markeres, 'fejl' skal markeres, '?' må kun spørge */
T.push(
  ["R1+R2", "Min far og jeg tog til stranden. Vi badede hele dagen.", false], ["R1+R2", "Både du og jeg ved godt, at det er løgn.", false],
  ["R5", "Tak for maden. Den var lækker.", false], ["R5", "Jo mere vi træner, jo bedre bliver vi.", false],
  ["R1", "Vi mødes kl. otte ved hallen. Tag madpakke med.", false], ["R1", "Hej Sara, jeg kommer lidt senere i dag.", false],
  ["R3", "Da jeg kom hjem, var mor allerede gået i seng.", false], ["R1+R2", "Jeg spiste en pizza og drak en cola bagefter.", false],
  ["R3+R4", "Træneren siger, at vi skal løbe mere. Formanden tror at det hjælper.", true], ["R1+R2", "Vi tabte kampen og vi var meget sure bagefter.", true],
  ["R3", "Når det regner bliver banen helt mudret.", true], ["R1", "i går spillede vi mod Vejle. vi vandt med to mål", true],
  ["R5", "Ja det vil jeg gerne.", true], ["R6", "\"Kom her.\" sagde hun.", true], ["R6", "Hun sagde: \"Kom her.\"", false],
  ["R7+R8", "Vi tog til Odense på Mandag. Det var sjovt.\n\nOm aftenen spiste vi pizza.", true], ["R1+R2", "Sara og hendes lillebror løb hjem, men de nåede ikke bussen.", false],
  ["R3", "Hvis du vil med så kom klokken tre.", true], ["R1", "Kære Ali, vi glæder os til at se dig.", false],
  ["R1+R2", "Mor og far kørte til Aarhus. Jeg og min bror blev hjemme.", false], ["R3", "Mens vi ventede på bussen begyndte det at sne.", true]
);
/* review 2: 15 korrekte + 8 sætninger med ordenstal/forkortelser/tal/anførselstegn (skal være umarkerede) og 11 forkerte */
T.push(
  ["R1+R2", "Efter kampen gik Sara og jeg hjem.", false], ["R1+R2", "I går spillede min bror og jeg fodbold i parken.", false],
  ["R1+R2", "Vi kom på en 2. plads i turneringen.", false], ["R1+R2", "Kampen er lørdag den 3. juni på stadion.", false],
  ["R3+R4", "Træneren siger, at vi er klar. Vi håber at vinde på lørdag.", false], ["R5", "Jo hurtigere vi løber, jo før er vi hjemme.", false],
  ["R1+R2", "Vi var trætte, men vi gik videre.", false], ["R5+R6", "Han råbte: »Kom nu!«", false],
  ["R7+R8", "Vi tog til Tyskland i påsken.\n\nDer mødte vi Lukas fra Berlin.", false], ["R3", "Når det regner, bliver vi inde og spiller kort.", false],
  ["R1+R2", "Mor og far var med, og de klappede hele kampen.", false], ["R1", "Jeg glemte min taske, så jeg måtte cykle hjem igen.", false],
  ["R3+R4", "Da vi kom hjem, sagde mor at maden var klar. Hun spurgte om vi var sultne.", false], ["R1+R2", "Han sagde at du og jeg skal spille sammen.", false],
  ["R1+R2", "12 drenge mødte op til træning.", false],
  ["R1", "Billetten koster 50 kr. og den kan købes i hallen.", false], ["R1", "Vi løb i 20 min. og gik så hjem.", false], ["R1", "Vi kører til Kbh. og ser byen.", false],
  ["R1", "Vi mødes kl. otte og spiser sammen.", false], ["R6", "Hun sagde: \"Vi ses i morgen.\"", false], ["R6", "»Kom nu!« råbte træneren.", false],
  ["R1", "Vi tager fx en sandwich og en is med.", false], ["R1", "3. g vandt over 2. g i fodbold.", false],
  ["R1+R2", "Vi spillede godt men vi tabte alligevel.", true], ["R1", "vi vandt kampen. træneren var glad.", true],
  ["R1", "Vi vandt kampen, vi fik is bagefter.", true], ["R3", "Da vi kom ud af hallen regnede det.", true],
  ["R3", "Hvis du vil være med skal du komme klokken fem.", true], ["R3+R4", "Han siger, at vi vinder. Hun tror at vi taber.", true],
  ["R5", "Nej det gør jeg ikke.", true], ["R5+R6", "\"Kom nu.\" sagde træneren.", true],
  ["R1+R2", "Jeg ringede til Emil og han kom med det samme.", true], ["R1", "Vi vandt kampen", true]
);
{ const r = M.tekstretter("på mandag tager sara til aarhus.\n\nDet bliver sjovt.", "R7+R8", ["Sara", "Aarhus"]); ok(r.length >= 3, "review 2: navne fra listen og lille begyndelsesbogstav markeres"); }
let tr = 0;
for (const [b, t, want] of T) { const r = M.tekstretter(t, b); tr++; ok(r.length > 0 === want, "tekstretter " + b + " " + JSON.stringify(t) + " → " + JSON.stringify(r)); for (const x of r) ok(!/så skal der|skal have stort\?|skal der komma/i.test(x["spørgsmål"]) || x.sikker, "neutralt spørgsmål: " + x["spørgsmål"]);
  for (const x of r) if (x.sikker) ok(["Starter teksten med stort bogstav?", "Mangler der et tegn til sidst?"].includes(x["spørgsmål"]), "kun to slags sikre markeringer: " + x["spørgsmål"]);
  for (const x of r) ok(x.start >= 0 && x.slut <= t.length && x.slut > x.start && x["spørgsmål"], "markering har start/slut/spørgsmål"); }
{ const r = M.tekstretter("Jeg mødte sara i byen. Sara var glad.", "R7", ["Sara"]); ok(r.length === 1 && "Jeg mødte sara i byen.".slice(r[0].start, r[0].slut) === "sara", "R7: navn fra elevens liste i lille"); tr++; }
{ const r = M.tekstretter("Vi trænede længe, vi var helt trætte.", "R1"); ok(r.length === 1 && !r[0].sikker && /Hvis ja/.test(r[0]["spørgsmål"]), "kommasplejsning: kun et neutralt spørgsmål, kan afvises"); tr++; }
{ const r = M.tekstretter("i går var vi ude", "R1"); ok(r.length === 2 && r.every(x => x.sikker), "stort begyndelsesbogstav og slut-tegn er sikre markeringer"); tr++; }
{ const r = M.tekstretter("", "R1"); ok(Array.isArray(r) && !r.length, "tom tekst"); tr++; }
/* volapyk og lås-koder */
for (const v of ["bla bla bla bla bla bla bla bla", "asdf qwrt sdfg hjkl", "aaaaa bbbbb ccccc", "hej hej hej hej hej hej"]) ok(M.volapyk(v), "volapyk: " + v);
for (const v of ["Vi spillede kamp i går. Det var sjovt. Vi vandt.", "Hvis det regner, bliver vi inde. Ellers går vi ud."]) ok(!M.volapyk(v), "ikke volapyk: " + v);
ok(["avis", "Avisens trykkeri", "fredag klokken tolv", "fredag kl. 12", "kl. 12.00", "klokken 12.00", "Vinter"].every(v => M.kodeOK(v, ["Avisen", "avis", "trykkeri", "tolv", "12", "Ellen Vinter", "Vinter"])), "kode: naturlige svar der INDEHOLDER koden godkendes");
ok(!M.kodeOK("avisen bageriet biblioteket", ["Avisen"], ["Bageriet", "Biblioteket", "Avisen"]) && !M.kodeOK("fem elleve tretten fjorten femten seksten tolv", ["tolv"]), "kode: opremsning af gæt godkendes ikke");
ok(M.kodeOK("avisn", ["Avisen"]) && M.kodeOK("AVISEN", ["Avisen"]) && M.kodeOK("ellen  vinter", ["Ellen Vinter"]) && M.kodeOK("12", ["tolv", "12"]), "kode: store/små bogstaver, mellemrum og én tastefejl");
ok(!M.kodeOK("bageriet", ["Avisen"]) && !M.kodeOK("11", ["12"]) && !M.kodeOK("", ["Avisen"]), "kode: forkerte svar afvises");
if (fs.existsSync(path.join(BANK, "historie.json"))) for (const k of JSON.parse(fs.readFileSync(path.join(BANK, "historie.json"), "utf8")).kapitler) ok(k.laas && Array.isArray(k.laas.kode) && k.laas.kode.length && k.laas.hint, "lås i " + k.verden + " har kode og hint");
ok(M.saetninger("Vi kom på en 2. plads i turneringen. Kampen er lørdag den 3. juni, og billetten koster 50 kr. til alle.") === 2 && M.saetninger("Vi kom. Vi gik! Hvorfor?") === 3, "sætninger tælles uden ordenstal og forkortelser");
console.log("Tekstretter:", tr, "sætninger testet");
console.log(fails ? fails + " fejl af " + checks + " tjek" : "OK – " + checks + " tjek");
process.exit(fails ? 1 : 0);
