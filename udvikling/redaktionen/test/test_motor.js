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
  /* v3: intet systemvalg – facit låser op uden valg, og ingen bankopgave har valgfrie komma (startkomma kræves) */
  ok(M.grade(m, f1).ok && M.grade(m, f1).unlocked && !m.strict, o.id + ": facit er rigtigt og låser op uden systemvalg");
  if (m.type === "klik") ok(!m.gaps.some(g => g.opt), o.id + ": (,) skal være påkrævet komma (startkomma kræves)");
  /* facit vist = original tekst (R1/R2–R5/R7) */
  if (m.type !== "afsnit") {
    const shownF = m.words.map((w, i) => M.shown(m, f1, i) + (m.type === "klik" ? f1[i] : "")).join(" ");
    ok(shownF === o.tekst.replace(/\(,\)/g, ","), o.id + ": facit vist ≠ tekst\n  " + shownF + "\n  " + o.tekst);
  }
  /* fjern ét påkrævet tegn → forkert */
  if (m.type === "klik") m.gaps.forEach((g, i) => { if (g.click && !g.opt && g.req) { const a = f1.slice(); a[i] = ""; ok(!M.grade(m, a, 1).ok, o.id + ": uden tegn nr. " + i + " er stadig rigtigt"); } });
  /* startkomma (det, der i banken stod som (,)) kan ikke undværes – i alle baner */
  if (m.type === "klik") { const toks0 = String(o.tekst).trim().split(/\s+/); toks0.forEach((t, i) => { if (/\(,\)$/.test(t) && m.gaps[i] && m.gaps[i].click) { const a = f1.slice(); a[i] = ""; const r = M.grade(m, a); ok(!r.ok && r.res[i] === "mangler", o.id + ": uden startkomma nr. " + i + " er stadig rigtigt"); } }); }
  if (m.type === "stort") m.words.forEach((w, i) => { if (w.req) { const a = f1.slice(); a[i] = false; ok(!M.grade(m, a).ok, o.id + ": uden stort i ord " + i); } });
  if (m.type === "afsnit") m.gaps.forEach((g, i) => { if (g.req) { const a = f1.slice(); a[i] = false; ok(!M.grade(m, a).ok, o.id + ": uden ¶ " + i); } });
  /* klik: alle påkrævede gaps kan klikkes */
  if (m.type === "klik") m.gaps.forEach((g, i) => { if (g.req) ok(g.click, o.id + ": påkrævet tegn i mellemrum, der ikke kan klikkes (" + i + ")"); });
  /* fælles menu: punktum foran og/men/eller/for/så (hvor facit er komma) er rigtigt; ? og punktum andre steder er forkert */
  if (m.type === "klik" && o.bane !== "R1") m.gaps.forEach((g, i) => { if (!g.click) return;
    const a = f1.slice(); a[i] = "?"; ok(!M.grade(m, a).ok, o.id + ": ? i mellemrum " + i + " er rigtigt");
    const p = f1.slice(); p[i] = "."; const r = M.grade(m, p).ok; ok(r === (g.req === "," && (g.alt || []).includes(".")), o.id + ": punktum i mellemrum " + i + (r ? " godkendt uden bindeord" : " afvist foran bindeord"));
    if (r) ok(/^\p{Lu}/u.test(M.shown(m, p, i + 1)), o.id + ": stort bogstav efter elevens punktum"); });
  /* tom besvarelse er låst */
  ok(!M.grade(m, M.blank(m), 0).unlocked && !M.grade(m, M.blank(m), 1).unlocked, o.id + ": tom besvarelse er ikke låst");
}
console.log("Bank:", bank.length, "opgaver", JSON.stringify(n));
/* v3: motoren virker med både gamle banker med (,) og nye med , – rå X_bank.json (kan stadig have (,)) */
{ let nRaa = 0;
  for (const f of fs.readdirSync(BANK).filter(f => /^[A-Z]_bank\.json$/.test(f))) for (const o of JSON.parse(fs.readFileSync(path.join(BANK, f), "utf8"))) {
    if (!o.tekst || !/\(,\)/.test(o.tekst)) continue; const m = M.parse(o, nm); if (m.type !== "klik") continue;
    const f1 = M.facit(m), ny = M.parse(Object.assign({}, o, {tekst: o.tekst.replace(/\(,\)/g, ",")}), nm);
    ok(M.grade(m, f1).ok && JSON.stringify(f1) === JSON.stringify(M.facit(ny)), o.id + " (rå): (,) og , giver samme facit");
    String(o.tekst).trim().split(/\s+/).forEach((t, i) => { if (/\(,\)$/.test(t) && m.gaps[i] && m.gaps[i].click) { const a = f1.slice(); a[i] = ""; ok(M.grade(m, a).res[i] === "mangler", o.id + " (rå): startkomma nr. " + i + " kan undværes"); nRaa++; } }); }
  console.log("Rå banker: " + nRaa + " startkomma (,) tjekket som påkrævet"); }

/* splejs-forklaring i R1 */
/* v3 §1: komma, hvor facit er punktum mellem to helsætninger uden bindeord → godkendt, men gult */
{ const m = M.parse({bane: "R1", type: "klik", tekst: "Vi kom for sent. Bussen var kørt."}, nm); const a = M.facit(m); a[3] = ","; const r = M.grade(m, a);
  ok(r.res[3] === "gul" && r.ok && r.gul.length === 1 && r.gul[0] === 3 && r.wrong === 0, "R1: komma i stedet for punktum (ingen bindeord) → godkendt, gul");
  ok(M.HVORFOR.gul === "Her kan du sætte punktum eller bruge et bindeord – det gør sætningen tydeligere.", "gul besked");
  ok(M.shown(m, a, 4) === "bussen", "R1: lille bogstav efter komma"); ok(M.shown(m, M.facit(m), 4) === "Bussen", "R1: stort efter punktum");
  const z = M.facit(m); z[6] = ","; ok(!M.grade(m, z).ok && M.grade(m, z).res[6] === "splejs", "R1: komma til sidst i teksten er forkert");
  ok(M.grade(m, M.facit(m)).gul.length === 0, "R1: facit giver ingen gul"); }
{ const m = M.parse({bane: "R1", type: "klik", tekst: "Hvor er bolden? Den lå her før."}, nm); const a = M.facit(m); a[2] = ","; ok(!M.grade(m, a).ok, "R1: komma hvor facit er ? = forkert"); }
{ const m = M.parse({bane: "R1", type: "klik", tekst: "Det regnede. Men vi gik en tur."}, nm); const a = M.facit(m); a[1] = ","; const r = M.grade(m, a); ok(r.ok && r.res[1] === "ok" && !r.gul.length, "R1: komma foran bindeord (facit punktum) = rigtigt, ikke gult"); }
{ const m = M.parse({bane: "R1", type: "klik", tekst: "Hun sagde: \"Vi går nu.\" Så gik hun."}, nm); ok(m.gaps.every(g => !(g.gul || []).length || g.req === "."), "R1: gul kun ved punktum"); }
/* fælles menu: alle klik-baner har intet · komma · punktum · ? */
for (const b of ["R1", "R2", "R3", "R4", "R5", "R9", "R10"]) ok(JSON.stringify(M.menuFor(b).map(x => x[0])) === JSON.stringify(["", ",", ".", "?"]) && M.menuFor(b).map(x => x[1]).join(",") === "intet,komma,punktum,?", "fælles menu i " + b);
/* R2: punktum foran og/men (facit komma) = rigtigt; punktum uden bindeord = forkert; ? = forkert */
{ const m = M.parse({bane: "R2", type: "klik", tekst: "Det regnede, men vi gik en tur. Vi var våde, vi frøs."}, nm); const f = M.facit(m);
  const a = f.slice(); a[1] = "."; ok(M.grade(m, a).ok && M.shown(m, a, 2) === "Men", "R2: punktum foran 'men' godkendes, og 'Men' får stort");
  const b2 = f.slice(); b2[9] = "."; ok(!M.grade(m, b2).ok && M.grade(m, b2).res[9] === "forkert", "R2: punktum uden bindeord (facit komma) = forkert");
  const c = f.slice(); c[1] = "?"; ok(!M.grade(m, c).ok, "R2: ? foran 'men' = forkert");
  const d = f.slice(); d[3] = "."; ok(!M.grade(m, d).ok && M.grade(m, d).res[3] === "ekstra", "R2: punktum, hvor der intet skal stå = forkert"); }
/* v3.1: overflødigt komma giver udsagnsledstesten (ikke i R5) */
{ const m = M.parse({bane: "R1", type: "klik", tekst: "I anden halvleg scorede Asta to flotte mål. Publikum jublede."}, nm); const f = M.facit(m);
  const a = f.slice(); a[2] = ","; const r = M.grade(m, a);
  ok(!r.ok && r.res[2] === "komma-ekstra" && /udsagnsled/.test(M.HVORFOR["komma-ekstra"]), "R1: komma efter adverbial forrest = komma-ekstra med udsagnsledstest");
  const m5 = M.parse({bane: "R5", type: "klik", tekst: "Vi skal bruge mel, sukker og smør."}, nm); const f5 = M.facit(m5);
  const i5 = m5.words.findIndex(w => /sukker/.test(w.base)); const b5 = f5.slice(); b5[i5] = ",";
  ok(M.grade(m5, b5).res[i5] === "ekstra", "R5: komma foran sidste og = almindelig ekstra (ingen udsagnsledstest)"); }
/* startkomma kræves: (,) og , virker ens */
{ for (const t of ["Mor sagde(,) at den var træt.", "Mor sagde, at den var træt."]) for (const b of ["R2", "R3", "R4"]) {
    const m = M.parse({bane: b, type: "klik", tekst: t}, nm); const f = M.facit(m);
    ok(f[1] === "," && !m.gaps[1].opt && m.needed === 1, b + " '" + t + "': startkomma er påkrævet");
    ok(M.grade(m, f).ok && !M.grade(m, f.map(() => "")).ok && M.grade(m, f.map(() => ""), 0).res[1] === "mangler", b + ": uden startkomma = mangler (også med gammelt sys=0)");
    ok(M.facit(m, 0)[1] === "," && M.facit(m, 1)[1] === ",", b + ": facit har startkomma uanset sys"); }
  ok(M.plain({tekst: "Mor sagde(,) at den var træt."}) === "Mor sagde, at den var træt." && M.plain({tekst: "Mor sagde(,) at den var træt."}, 0) === "Mor sagde, at den var træt.", "plain: startkomma altid med"); }
/* R4: intet systemvalg – grade kræver intet valg og har ingen system-koder */
{ const m = M.parse({bane: "R4", type: "klik", tekst: "Jeg tror(,) at hun kommer. Han spurgte, om vi var klar."}, nm); const f = M.facit(m);
  ok(!m.strict && M.grade(m, f).unlocked && M.grade(m, f).ok && M.grade(m, f).chosen, "R4: ingen systemvalg – facit afleveres og er rigtigt");
  const a = f.slice(); a[1] = ""; const r = M.grade(m, a); ok(!r.ok && r.res[1] === "mangler" && !r.res.some(x => /^sys|system/.test(x || "")), "R4: blandet = startkomma mangler (ingen system-kode)");
  ok(!("system" in M.HVORFOR) && !("sys-mangler" in M.HVORFOR) && !("sys-ekstra" in M.HVORFOR), "HVORFOR har ingen system-tekster"); }

/* trykfejl-jagt: fejlen laves ved at fjerne et tegn/stort bogstav – aldrig komma mellem helsætninger */
for (const b of ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10"]) for (let seed = 1; seed <= 40; seed++) {
  let s = seed * 7919; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const t = M.trykfejl(bank, b, rnd);
  ok(t && t.svar.length === 3 && t.svar.includes(t.facit) && new Set(t.svar).size === 3, "trykfejl " + b);
  if (t && t.bane === "R1") ok(!t.svar.some(x => x.includes(",")), "trykfejl R1 indeholder komma: " + t.facit);
}
ok(!nm.has("I"), "'I' er ikke et navn (R1 afslører ikke sætningsstart)");
/* R3: startkomma kræves også uden for R4 (v3) */
{ const m = M.parse({bane: "R3", type: "klik", tekst: "Hunden(,) der fandt bolden, løb hjem. Mor sagde(,) at den var træt."}, nm); const a = M.facit(m, 1); a[0] = ""; ok(!M.grade(m, a).ok && M.grade(m, a).res[0] === "mangler", "R3: manglende startkomma er forkert"); }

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
  ["R4", "Hun siger at det regner. Han tror at det klarer op.", true],     // v3: startkomma kræves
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
  ["R3+R4", "Da vi kom hjem, sagde mor at maden var klar. Hun spurgte om vi var sultne.", true], ["R1+R2", "Han sagde at du og jeg skal spille sammen.", false],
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
/* ---------- v2: de tre regler i motoren (store tekster) + byens kort ---------- */
{
  const VP = path.join(BANK, "verden.json");
  const VERDEN = JSON.parse(fs.readFileSync(fs.existsSync(VP) ? VP : path.join(__dirname, "eksempel_verden.json"), "utf8"));
  const KV = VERDEN.kvarterer;
  const H = fs.existsSync(path.join(BANK, "historie.json")) ? JSON.parse(fs.readFileSync(path.join(BANK, "historie.json"), "utf8")) : {kapitler: []};
  /* samme navnesæt som spillet bygger (spil_skabelon.html → NAMES) */
  const NM = M.navnesaet(bank.filter(o => !/^S\d/.test(o.id)), KV, H);
  const vis = (m, a) => m.words.map((w, i) => M.shown(m, a, i) + (m.type === "klik" ? (a[i] || "") : "")).join(" ");
  let v2 = 0;
  /* REGEL 1: R1-runde før komma-runde – ved komma foran og/men/eller/for/så mellem to helsætninger er både intet og punktum rigtigt */
  for (const K of KV) {
    const st = K.stortekst, r1 = st.runder.indexOf("R1");
    if (r1 < 0 || !st.runder.slice(r1 + 1).some(b => M.KAT[b] === "C")) continue;
    const o = M.rundeOpgave(K, r1, []), m = M.parse(o, NM), f = M.facit(m, 0);
    const opt = m.gaps.map((g, i) => g.opt ? i : -1).filter(i => i >= 0);
    ok(opt.length >= 1, K.id + " regel 1: R1-runden har valgfrie punktummer foran bindeord");
    ok(M.grade(m, f, null).ok, K.id + " regel 1: intet ved alle valgfrie = rigtigt");
    const alle = f.slice(); opt.forEach(i => alle[i] = "."); ok(M.grade(m, alle, null).ok, K.id + " regel 1: punktum ved alle valgfrie = rigtigt");
    opt.forEach(i => { const a = f.slice(); a[i] = "."; ok(M.grade(m, a, null).ok, K.id + " regel 1: punktum ved valgfrit nr. " + i + " = rigtigt");
      const q = f.slice(); q[i] = "?"; ok(!M.grade(m, q, null).ok, K.id + " regel 1: ? ved valgfrit nr. " + i + " = forkert");
      ok(/^\p{Ll}/u.test(m.words[i + 1].base) && /^\p{Lu}/u.test(M.shown(m, a, i + 1)), K.id + " regel 1: ordet efter elevens punktum vises med stort"); v2 += 3; });
    m.gaps.forEach((g, i) => { if (g.click && g.req && !g.opt) { const a = alle.slice(); a[i] = ""; ok(!M.grade(m, a, null).ok, K.id + " regel 1: påkrævet punktum nr. " + i + " kan ikke undværes"); } });
    ok(!M.grade(m, M.blank(m), null).unlocked, K.id + " regel 1: tom R1-runde er låst");
    /* eleven vælger punktum ved det første valgfrie sted → står rettet i næste runde, og kommaet dér udgår */
    const a = f.slice(); a[opt[0]] = ".";
    const valg = M.rundeValg(m, a, o.idx), full = st.tekst.split(/\s+/);
    ok(valg.length === 1 && /,$/.test(full[valg[0]]), K.id + " regel 1: rundeValg peger på kommaets ord i hele teksten");
    for (let r = r1 + 1; r < st.runder.length; r++) {
      const o2 = M.rundeOpgave(K, r, valg), m2 = M.parse(o2, NM), j = o2.idx.indexOf(valg[0]);
      ok(/\.$/.test(o2.tekst.split(" ")[j]) && /^\p{Lu}/u.test(o2.tekst.split(" ")[j + 1]), K.id + " runde " + (r + 1) + ": elevens punktum + stort bogstav står rettet");
      if (M.KAT[st.runder[r]] === "C") {
        ok(!m2.gaps[j].click && !m2.gaps[j].req, K.id + " runde " + (r + 1) + ": kommaet ved elevens punktum udgår af komma-runden");
        const n0 = M.parse(M.rundeOpgave(K, r, []), NM).gaps.filter(g => g.req === ",").length, n1 = m2.gaps.filter(g => g.req === ",").length;
        ok(n1 === n0 - 1, K.id + " runde " + (r + 1) + ": ét komma færre i komma-runden (" + n0 + " → " + n1 + ")");
        ok(M.grade(m2, M.facit(m2, 1), 1).ok, K.id + " runde " + (r + 1) + ": facit efter elevens valg er rigtigt");
      }
      v2 += 2;
    }
  }
  /* regel 1 er generel og MILD: ALLE komma foran og/men/eller/for/så i ukendte tekster – også "træt, men glad" */
  const syn = {id: "X", stortekst: {tekst: "Vi tabte kampen mod Søby, men vi grinede bagefter. Hun var træt, men glad. Det regnede, så vi blev inde. Da vi kom hjem, og maden var klar, spiste vi. Han løb hurtigt, for han var sent på den. Vi købte æbler, pærer og bananer.", runder: ["R1", "R2"]}};
  { const o = M.rundeOpgave(syn, 0, []), w = o.tekst.split(" ");
    const optAt = w.map((t, i) => /\(\.\)$/.test(t) ? t.replace("(.)", "") : null).filter(Boolean);
    ok(JSON.stringify(optAt) === JSON.stringify(["Søby", "træt", "regnede", "hjem", "hurtigt"]), "regel 1 mild: valgfrit punktum ved alle komma foran bindeord (fik " + JSON.stringify(optAt) + ")");
    ok(!o.tekst.replace(/\(,\)/g, "").includes(","), "regel 1: R1-runden viser ingen komma");
    { const m0 = M.parse(o, NM); ok(!vis(m0, M.blank(m0)).includes(",") && !vis(m0, M.blank(m0)).includes("("), "regel 1: R1-runden viser hverken komma eller markør");
      /* komma i R1-runden: rigtigt ved (.)-steder (det endelige tegn), neutralt ved andre komma-steder, gult ved punktum uden bindeord */
      const f0 = M.facit(m0, 0), kk = f0.slice(); m0.gaps.forEach((g, i) => { if (g.opt || (g.alt || []).includes(",")) kk[i] = ","; });
      const rk = M.grade(m0, kk); ok(rk.ok && !rk.gul.length, "regel 1: komma ved alle bindeord- og komma-steder i R1-runden = rigtigt");
      const hj = w.findIndex(t => t.startsWith("Da")); ok(hj < 0 || m0.gaps.some(g => !g.req && (g.alt || []).includes(",")), "regel 1: kommaet efter ledsætningen er neutralt i R1-runden"); }
    const m = M.parse(o, NM), f = M.facit(m, 0), opt = m.gaps.map((g, i) => g.opt ? i : -1).filter(i => i >= 0);
    const a = f.slice(); opt.forEach(i => a[i] = "."); ok(M.grade(m, a, null).ok && M.grade(m, f, null).ok, "regel 1 mild: punktum overalt og intet overalt er begge rigtige");
    const k = w.findIndex(t => t.startsWith("træt")), j = o.idx[k];
    const valg = M.rundeValg(m, (() => { const b = f.slice(); b[k] = "."; return b; })(), o.idx);
    const o2 = M.rundeOpgave(syn, 1, valg), w2 = o2.tekst.split(" "), m2 = M.parse(o2, NM), k2 = o2.idx.indexOf(j);
    ok(w2[k2] === "træt." && w2[k2 + 1] === "Men" && !m2.gaps[k2].click, "regel 1: 'træt. Men glad' står rettet, og kommaet udgår af komma-runden");
    ok(w.filter(t => /(æbler|pærer)/.test(t)).every(t => !/\(\.\)/.test(t)), "regel 1: komma i opremsning (ikke foran bindeord) giver intet valgfrit punktum");
    v2 += 5; }
  /* REGEL 2: runde_regler – én runde kan dække flere regler; logges som rundens første regel, viser rundens forklaring */
  for (const K of KV) K.stortekst.runder.forEach((b, r) => {
    const o = M.rundeOpgave(K, r, []), rr = (K.stortekst.runde_regler || {})[b];
    ok(o.bane === (rr ? rr[0] : b) && o.id === "ST-" + K.id + "-" + o.bane, K.id + " regel 2: runde " + (r + 1) + " logges som " + o.bane + " med qid " + o.id);
    ok(o.forklaring === (K.stortekst.forklaringer || {})[b] && o.forklaring, K.id + " regel 2: runde " + (r + 1) + " har sin egen forklaring");
    if (rr) ok(o.regler.join("+") === rr.join("+") && o.delregel === "stor tekst " + rr.join("+"), K.id + " regel 2: runden dækker " + rr.join("+"));
    const m = M.parse(o, NM); if (m.type !== "vaelg") { ok(m.needed >= 1 || m.type === "afsnit", K.id + " runde " + (r + 1) + ": mindst ét påkrævet tegn"); ok(M.grade(m, M.facit(m, 1), 1).ok, K.id + " runde " + (r + 1) + ": facit er rigtigt"); }
    v2 += 2;
  });
  { const K = {id: "KX", stortekst: {tekst: "Når vi kommer, spiser vi. Jeg spiste, og hun sov.", runder: ["R2"], runde_regler: {R2: ["R2", "R3"]}, forklaringer: {R2: "Komma efter ledsætning og mellem helsætninger."}}};
    const o = M.rundeOpgave(K, 0, []); ok(o.bane === "R2" && o.id === "ST-KX-R2" && o.regler.length === 2 && o.forklaring.startsWith("Komma efter"), "regel 2: R2+R3-runde logges som R2"); v2++; }
  /* REGEL 3: {RV1}/{RV2} er indlejrede replikvalg (vælg-trin), ikke mellemrum; navne vises ikke med lille */
  for (const K of KV) {
    const st = K.stortekst, phs = (st.tekst.match(/\{RV\d+\}/g) || []);
    for (const ph of phs) {
      const rv = (st.replikvalg || []).find(x => "{" + x.id + "}" === ph);
      ok(rv && rv.svar.includes(rv.facit) && new Set(rv.svar).size === rv.svar.length && rv.svar.length >= 2, K.id + " regel 3: " + ph + " har replikvalg med facit blandt svarene");
      st.runder.forEach((b, r) => { const o = M.rundeOpgave(K, r, []), m = M.parse(o, NM); if (m.type !== "klik") return;
        const j = m.words.findIndex(w => w.base === ph); ok(j >= 0 && !m.gaps[j].click, K.id + " regel 3: " + ph + " er ikke et mellemrum i runde " + (r + 1));
        ok(j < 1 || !m.gaps[j - 1].req || m.gaps[j - 1].click, K.id + " regel 3: ordet før " + ph + " er uændret"); v2 += 2; });
    }
    /* navne: ord med stort i facit, der ikke står efter et slut-tegn → vises med stort i alle runder */
    st.runder.forEach((b, r) => { const o = M.rundeOpgave(K, r, []), m = M.parse(o, NM); if (m.type !== "klik" || b !== "R1") return;
      const blank = vis(m, M.blank(m)).split(" ");
      o.tekst.split(" ").forEach((w, i) => { const c = w.replace(/\(\.\)|[^\p{L}]/gu, ""); if (NM.has(c)) { ok(/^\p{Lu}/u.test(blank[i].replace(/^[^\p{L}]+/u, "")), K.id + " regel 3: navnet " + c + " vises med stort i R1-runden"); v2++; } });
      ok(/^\p{Lu}/u.test(blank[0]), K.id + ": første ord vises med stort"); });
  }
  ok(["Asta", "Viggo", "Noah", "Strandby", "Mira", "Jonas", "Bob", "Hansen"].filter(n => KV.some(K => K.stortekst.tekst.includes(n) || K.ankomst.npc.includes(n))).every(n => NM.has(n)), "regel 3: navne fra de store tekster og personerne er i navnesættet");
  { const ikke = ["Lørdag", "Halvdelen", "Ingen", "Til", "Vi", "Jeg", "Hvem", "Nu", "Kom", "Der", "Bliv", "Gå", "Ser", "Vil", "Kære", "Huset", "Røde", "Redaktøren", "Træner"].filter(n => NM.has(n));
    ok(!ikke.length, "navne: sætningsbegyndelser/titler er IKKE navne (fandt " + ikke.join(",") + ")"); ok(NM.has("Ellen") && NM.has("Vinter") && NM.has("Liv"), "navne: kendte navne (Ellen Vinter, Liv) er med"); }
  /* hul 1: intet "!" i R1-menuen, og ingen R1-opgave kræver "!" */
  ok(!M.MENU.R1.some(x => x[0] === "!"), "R1-menuen har ikke '!'");
  { let n = 0; for (const o of bank.filter(o => o.bane === "R1" && o.tekst)) { const m = M.parse(o, NM); n += m.gaps.filter(g => g.req === "!").length; }
    for (const K of KV) K.stortekst.runder.forEach((b, r) => { if (b === "R1") n += M.parse(M.rundeOpgave(K, r, []), NM).gaps.filter(g => g.req === "!").length; });
    ok(n === 0, "ingen R1-opgave, spor eller stor tekst kræver '!' (" + n + ")"); }
  /* hul 2: en senere runde fjerner aldrig tegn, som en tidligere runde har rettet */
  for (const K of KV) {
    const st = K.stortekst, full = st.tekst.split(/\s+/), kats = st.runder.map(b => M.KAT[b]);
    ok(new Set(kats).size === kats.length, K.id + ": hver runde har sin egen slags tegn (" + st.runder.join(",") + ")");
    const krav = {E: full.filter(t => /[.?!]["»”]?$/.test(t)).length, C: full.filter(t => /,$/.test(t) && !/\(,\)$/.test(t)).length};
    st.runder.forEach((b, r) => { const t = M.rundeOpgave(K, r, []).tekst.split(" ");
      for (let q = 0; q < r; q++) { const kq = kats[q]; if (!(kq in krav)) continue;
        const har = kq === "E" ? t.filter(x => /[.?!]["»”]?$/.test(x)).length : t.filter(x => /,$/.test(x) && !/\(,\)$/.test(x)).length;
        ok(har >= krav[kq], K.id + " runde " + (r + 1) + ": tegnene fra runde " + (q + 1) + " (" + st.runder[q] + ") står stadig (" + har + "/" + krav[kq] + ")"); } });
  }
  { const K2 = KV.find(K => K.id === "K2"), o = M.rundeOpgave(K2, 0, []), m = M.parse(o, NM);
    ok(K2.stortekst.runder.length === 1 && o.regler.join("+") === "R3+R4" && !m.strict && o.bane === "R3", "K2: én samlet runde R3+R4 uden systemvalg, logges som R3");
    const f = M.facit(m); ok(M.grade(m, f).unlocked && M.grade(m, f).ok, "K2: facit med startkomma afleveres og er rigtigt");
    const st0 = String(K2.stortekst.tekst).split(/\s+/).filter(t => t !== "¶" && t !== "(¶)"), sk = st0.findIndex(t => /\(,\)$/.test(t) || /^(sagde|siger|tror|troede|ved|vidste|spurgte|håber|mente),$/.test(t));
    if (sk >= 0) { const a = f.slice(); a[sk] = ""; ok(!M.grade(m, a).ok, "K2: uden startkomma er forkert"); } }
  /* hul 10: Din tur skal handle om rammens emne */
  { const K1 = KV[0].dintur.ramme; ok(!M.omEmnet("Min hund hedder Fido, og den er meget sød. Jeg kan godt lide pizza med ost.", K1) && M.omEmnet("Træningen er flyttet til mandag, og holdet mødes klokken fem.", K1), "Din tur: tekst om noget andet afvises, tekst om emnet godkendes");
    ok(KV.every(K => M.noegleord(K.dintur.ramme).length >= 3), "Din tur: hver ramme har mindst 3 nøgleord"); }
  /* hul 12 og 4: ingen dobbelte navne i samme kvarter, og finalens navn står ikke på K5's personer før låsen */
  ok(KV.every(K => K.ankomst.npc !== K.dintur.npc), "ingen to personer med samme navn i samme kvarter");
  { const K5 = KV[4]; ok(!/Vinter|Ellen/.test(K5.dintur.npc + " " + K5.dintur.ramme + " " + K5.ankomst.npc) && /Asta/.test(K5.laas.opgave), "K5: Din tur-personen røber ikke navnet; låsen kræver sammenkobling (Asta)"); }
  console.log("v2-regler:", v2, "tjek af de store tekster");

  /* byens kort: alle steder kan nås, når kvarterets egne porte er åbne – og en lukket port spærrer */
  const V = require("../verden.js"), WD = V.lav();
  ok(WD.spawn && V.kvarterVed(WD, WD.spawn.x, WD.spawn.y) === 0, "kort: start i kvarter 1");
  const start = [Math.floor(WD.spawn.x), Math.floor(WD.spawn.y)];
  for (let vi = 0; vi < 5; vi++) {
    const ab = [0, 1, 2, 3, 4].map(i => i < vi), P = V.placer(WD, KV[vi], vi);
    ok(Object.keys(P.res).length === KV[vi].steder.length, KV[vi].id + ": alle " + KV[vi].steder.length + " steder har en plads på kortet");
    const navne = Object.entries(P.res).filter(([id, s]) => (V.PLADSER[KV[vi].id] || {})[KV[vi].steder.find(x => x.id === id).navn] === s.ch).length;
    ok(navne === KV[vi].steder.length, KV[vi].id + ": hvert sted står på den plads, der passer til navnet (" + navne + "/" + KV[vi].steder.length + ")");
    for (const s of WD.slots.filter(s => s.vi === vi)) ok(V.nabo(WD, ab, s.x, s.y, start), KV[vi].id + ": " + s.ch + " (" + s.x + "," + s.y + ") kan nås");
    if (vi < 4) { const luk = [0, 1, 2, 3, 4].map(i => i < vi), naeste = WD.slots.filter(s => s.vi === vi + 1); ok(naeste.every(s => !V.nabo(WD, luk, s.x, s.y, start)), KV[vi].id + ": porten spærrer for kvarter " + (vi + 2), "");
      const fri = []; for (let y = 0; y < V.H; y++) for (let x = 0; x < V.W; x++) if (WD.dist[y * V.W + x] === vi + 1 && !V.fast(WD, x, y, luk)) fri.push([x, y]);
      ok(fri.length > 50 && fri.every(f => !V.sti(WD, luk, start, f)), KV[vi].id + ": ingen vej uden om porten (" + fri.length + " frie felter i kvarter " + (vi + 2) + " er spærret)");
      ok(fri.every(f => V.sti(WD, [0, 1, 2, 3, 4].map(i => i <= vi), start, f)), KV[vi].id + ": når porten er åben, kan hele kvarter " + (vi + 2) + " nås"); }
  }
  { const p = {x: WD.spawn.x, y: WD.spawn.y}; for (let k = 0; k < 400; k++) V.flyt(WD, [], p, 0, -.05); ok(!V.fast(WD, Math.floor(p.x), Math.floor(p.y - .3), []) && p.y > 1, "kollision: spilleren går ikke gennem kanten"); }
}
console.log("Tekstretter:", tr, "sætninger testet");
console.log(fails ? fails + " fejl af " + checks + " tjek" : "OK – " + checks + " tjek");
process.exit(fails ? 1 : 0);
