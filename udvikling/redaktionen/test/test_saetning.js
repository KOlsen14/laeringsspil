/* Unit-test af Sætningsretteren (saetning.js) mod test/saetninger.json.
   Kør: node test/test_saetning.js  (fra udvikling/redaktionen). Tilføj -v for at se alle afvigelser.
   Krav (DESIGN_V3 §2): 0 falske sikre fejl på korrekte sætninger, ≥ 85 % af kommafejlene fanget (fejl eller spørgsmål),
   struktur rigtig i ≥ 90 %. */
const fs = require("fs"), path = require("path");
const S = require("../saetning.js");
const K = JSON.parse(fs.readFileSync(path.join(__dirname, "saetninger.json"), "utf8"));
const V = process.argv.includes("-v");
let falskeSikre = 0, korrekte = 0, falskeSpm = 0, fejlIalt = 0, fanget = 0, fangetSikkert = 0, strukturOK = 0, andreOK = 0, andreIalt = 0, qOK = 0, qIalt = 0;
const afvig = [];
for (const k of K) {
  const r = S.analyser(k.t), s = r.saetninger[0];
  if (r.saetninger.length !== 1) { afvig.push("SPLIT " + k.t + " → " + r.saetninger.length + " sætninger"); }
  if (s.struktur === k.s) strukturOK++; else afvig.push("STRUKTUR " + JSON.stringify(k.t) + " forventet " + k.s + ", fik " + s.struktur);
  const fundet = s.kommaFejl.map(f => ({slags: f.slags, ord: f.ord, sikker: f.sikker}));
  const forventet = k.f.map(x => { const [slags, ord] = x.split("@"); return {slags, ord}; });
  if (!forventet.length) {
    korrekte++;
    const sikre = fundet.filter(f => f.sikker);
    if (sikre.length) { falskeSikre += sikre.length; afvig.push("FALSK SIKKER " + JSON.stringify(k.t) + " → " + JSON.stringify(sikre)); }
    const spm = fundet.filter(f => !f.sikker).length + s.spoergsmaal.filter(q => !(k.q || []).includes(q.slags)).length;
    if (spm) { falskeSpm++; afvig.push("spørgsmål på korrekt " + JSON.stringify(k.t) + " → " + JSON.stringify(fundet) + " " + s.spoergsmaal.map(q => q.slags)); }
  }
  for (const e of forventet) {
    fejlIalt++;
    const hit = fundet.find(f => f.ord === e.ord && (f.slags === e.slags || (f.slags.startsWith("mangler") && e.slags.startsWith("mangler"))));
    if (hit) { fanget++; if (hit.sikker) fangetSikkert++; }
    else afvig.push("MISSET " + JSON.stringify(k.t) + " " + e.slags + "@" + e.ord + " → " + JSON.stringify(fundet));
  }
  /* fundne sikre fejl, der ikke var forventet i forkerte sætninger, tæller også som falske */
  if (forventet.length) for (const f of fundet.filter(f => f.sikker)) if (!forventet.some(e => e.ord === f.ord)) { falskeSikre++; afvig.push("FALSK SIKKER (ekstra) " + JSON.stringify(k.t) + " → " + JSON.stringify(f)); }
  for (const q of k.q || []) { qIalt++; if (s.spoergsmaal.some(x => x.slags === q)) qOK++; else afvig.push("MANGLER SPØRGSMÅL " + q + " " + k.t); }
  for (const a of k.a || []) { andreIalt++; if (s.andreFejl.some(x => x.slags === a)) andreOK++; else afvig.push("MANGLER " + a + " " + k.t); }
  if (!k.a && s.andreFejl.length) { falskeSikre++; afvig.push("FALSK andreFejl " + k.t + " " + JSON.stringify(s.andreFejl)); }
  if (k.p !== undefined && s.point !== k.p) afvig.push("POINT " + k.t + " forventet " + k.p + ", fik " + s.point);
  /* point kun ved rigtige kommaer */
  if (s.kommaFejl.some(f => f.sikker) && s.point !== 0) afvig.push("POINT trods fejl " + k.t);
}
/* ekstra: flere sætninger i én tekst, tom tekst */
const multi = S.analyser("Vi tog til Kbh. Det var sjovt. Vi kom hjem kl. 22, og så sov vi.");
const multiOK = multi.saetninger.length === 3;
const tom = S.analyser("").saetninger.length === 0;
/* punktum + lille bogstav = ny sætning med sikker stort-bogstav-fejl – men ikke efter forkortelser/ordenstal */
const delt = S.analyser("i går var vi i Legoland. det var sjovt.").saetninger;
const delOK = delt.length === 2 && delt.every(x => x.andreFejl.some(a => a.slags === "stort-bogstav" && a.sikker));
const ikkeDelt = ["Vi mødes kl. otte ved hallen.", "Billetten koster 50 kr. og kan købes i døren.", "Vi kom på en 2. plads.", "Vi tager bl.a. en is med.", "\"Kom nu.\" sagde hun."].every(t => S.analyser(t).saetninger.length === 1);
if (!delOK || !ikkeDelt) afvig.push("SPLIT ved punktum + lille bogstav: delt " + delOK + ", forkortelser " + ikkeDelt);
/* rangorden for point (DESIGN_V3 §2) */
const P = t => S.analyser(t).saetninger[0].point;
const rang = P("Jeg kommer, hvis jeg kan.") < P("Min bror, som er 15 år, spiller fodbold.") && P("Min bror, som er 15 år, spiller fodbold.") < P("Jeg tror, at han kommer, når han har fri.") && P("Jeg tror, at han kommer, når han har fri.") < P("Jeg ved godt, at det er svært, men jeg prøver, fordi jeg vil blive bedre.");
if (V || afvig.length) afvig.forEach(a => console.log(" -", a));
const pct = (a, b) => (100 * a / b).toFixed(1) + " %";
console.log(`\n${K.length} sætninger (${korrekte} med korrekte kommaer, ${K.length - korrekte} med ${fejlIalt} kommafejl)`);
console.log(`Falske sikre fejl:            ${falskeSikre}   (krav 0)`);
console.log(`Kommafejl fanget:             ${fanget}/${fejlIalt} = ${pct(fanget, fejlIalt)}   (krav ≥ 85 %), heraf som sikker fejl: ${fangetSikkert}`);
console.log(`Struktur rigtig:              ${strukturOK}/${K.length} = ${pct(strukturOK, K.length)}   (krav ≥ 90 %)`);
console.log(`Korrekte med unødigt spørgsmål: ${falskeSpm}/${korrekte}`);
console.log(`Gule punktum-spørgsmål:       ${qOK}/${qIalt};  stort bogstav/slut-tegn: ${andreOK}/${andreIalt}`);
console.log(`Punktum + lille bogstav deles: ${delOK && ikkeDelt ? "ok" : "FEJL"}`);
console.log(`Flere sætninger: ${multiOK ? "ok" : "FEJL"}; tom tekst: ${tom ? "ok" : "FEJL"}; pointrangorden: ${rang ? "ok" : "FEJL"}`);
const bestaaet = falskeSikre === 0 && fanget / fejlIalt >= 0.85 && strukturOK / K.length >= 0.9 && multiOK && tom && rang && delOK && ikkeDelt && qOK === qIalt && andreOK === andreIalt;
console.log(bestaaet ? "BESTÅET" : "IKKE BESTÅET");
process.exit(bestaaet ? 0 : 1);
