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
const ikkeDelt = ["Han hedder H.C. og bor i Ry.", "Vi mødes kl. otte ved hallen.", "Billetten koster 50 kr. og kan købes i døren.", "Vi kom på en 2. plads.", "Vi tager bl.a. en is med.", "\"Kom nu.\" sagde hun."].every(t => S.analyser(t).saetninger.length === 1);
if (!delOK || !ikkeDelt) afvig.push("SPLIT ved punktum + lille bogstav: delt " + delOK + ", forkortelser " + ikkeDelt);
/* rangorden for point (DESIGN_V3 §2) */
const P = t => S.analyser(t).saetninger[0].point;
const rang = P("Jeg kommer, hvis jeg kan.") < P("Min bror, som er 15 år, spiller fodbold.") && P("Min bror, som er 15 år, spiller fodbold.") < P("Jeg tror, at han kommer, når han har fri.") && P("Jeg tror, at han kommer, når han har fri.") < P("Jeg ved godt, at det er svært, men jeg prøver, fordi jeg vil blive bedre.");
/* ---------- v3 pakke 2: regression (REVIEW_V3_C) ---------- */
const v3 = [];
const A1 = t => S.analyser(t).saetninger;
const sikreAf = s => s.kommaFejl.filter(f => f.sikker).length + s.andreFejl.length;
/* blindtest + stresssætninger (test/blind_c): korrekte = 0 falske "forkert", 0 forkerte opdelinger, 0 spærrende spørgsmål */
const BL = JSON.parse(fs.readFileSync(path.join(__dirname, "blind_c", "blind.json"), "utf8"));
const ST = JSON.parse(fs.readFileSync(path.join(__dirname, "blind_c", "stress.json"), "utf8")).korrekte;
const STRESS_EKSTRA = ["Han hedder H.C. og bor i Ry.", "A.P. Møller var en dansk skibsreder.", "Vi så H.C. Andersens hus i Odense.",
  "Læg dig ned, lillebror, og sluk lyset.", "Kom her, Sara, og se på det.", "Lige da jeg kom ind, ringede telefonen.", "Lige før vi gik, begyndte det at regne.",
  "Den, der vinder, får en pokal.", "Hvis du vil, kan du sove hos os.", "Det er værre, end det var.", "Jeg ved ikke, hvor han er.", "Odense, den største by på Fyn, har en stor zoo.",
  "Min bedste ven, Emil, bor i Ribe.", "\"Det ved jeg ikke,\" svarede hun, \"men jeg skynder mig.\"", "Vi bor i Vejle, men min far arbejder i Fredericia.",
  "Hun syntes, at det var sjovt.", "Jeg synes, at matematik er svært, men jeg øver mig.", "Jeg tror, at hun kommer, og han bliver hjemme."];
let blindFalske = 0, blindSpm = 0, blindSplit = 0;
for (const t of BL.korrekte.concat(ST, STRESS_EKSTRA)) {
  const r = A1(t);
  if (r.length !== 1) { blindSplit++; v3.push("SPLIT (blind/stress) " + t + " → " + r.length); continue; }
  const s = r[0];
  if (sikreAf(s)) { blindFalske++; v3.push("FALSK FORKERT (blind/stress) " + t + " " + JSON.stringify(s.kommaFejl.filter(f => f.sikker).map(f => f.slags + "@" + f.ord).concat(s.andreFejl.map(a => a.slags)))); }
  else if (!s.pointOk) { blindSpm++; v3.push("spærrende spørgsmål på korrekt (blind/stress) " + t + " " + s.aabneSpoergsmaal.map(q => q.slags).join(",")); }
}
let blindTot = 0, blindHit = 0, blindSik = 0;
for (const [t, exp] of BL.fejl) {
  const r = A1(t), k = r.flatMap(x => x.kommaFejl), q = r.flatMap(x => x.spoergsmaal), a = r.flatMap(x => x.andreFejl);
  for (const e of exp) {
    blindTot++;
    const h = (e.startsWith("k@") || e.startsWith("o@")) ? k.find(f => f.ord === e.slice(2)) : e === "stort" ? a.find(x => x.slags === "stort-bogstav") : e === "slut" ? a.find(x => x.slags === "slut-tegn")
      : e === "spm" ? q.find(x => x.slags === "spoergsmaalstegn") : e === "gul" ? q.find(x => x.slags === "punktum-mulighed") : null;
    if (h) { blindHit++; if (h.sikker) blindSik++; }
  }
  if (r.some(x => x.point > 0) && exp.some(e => e !== "gul")) v3.push("POINT trods fejl (blind) " + t);
}
/* snyd (REVIEW_V3_C + reviewerens snydeforsøg): 0 point */
const SNYD = ["Vi spiste, da vi, når vi, hvis vi, kom hjem.", "Min hund, som er, spiser, fordi den, er sulten hver dag.", "Han kommer, fordi han, kommer i morgen tidlig med toget.",
  "Han kommer, fordi han, kommer.", "Jeg ved, at det er, fordi det er sådan, når man er glad.", "Jeg ved, at det er, fordi det er.", "Den, der er, er, når den er glad i dag.",
  "Den, der er, er, når den er.", "Jeg, der er, ved, at du, som er, kommer.", "Det er, som det er, når det er.", "Huset, som er, ligger ved skoven.", "Jeg, som jeg, er jeg, fordi jeg er jeg.",
  "Blob, som blib, blobber blab.", "Fordi, når, hvis, at, som, der."];
let snydOK = 0;
for (const t of SNYD) { const s = A1(t)[0]; if (s && s.point === 0 && s.stjerner === 0 && !s.pointOk) snydOK++; else v3.push("SNYD gav point: " + t + " → " + (s && s.point)); }
/* C1: åbent kommaspørgsmål → pointOk false, 0 point/stjerner, men pointHvisRigtigt bevaret; gul punktum-mulighed spærrer ikke */
const c1 = [["Jeg synes at matematik er svært men jeg øver mig.", false], ["Han løb hurtigere end jeg havde troet, fordi han havde trænet.", false],
  ["Jeg tror, at hun kommer og han bliver hjemme.", false], ["Vi bor i vejle, fordi min far arbejder i fredericia.", false], ["Min ven fra odense kommer i morgen.", false],
  ["Først spiste vi, så gik vi en tur.", true], ["Jeg kommer, hvis jeg kan.", true]];
let c1OK = 0;
for (const [t, ok] of c1) { const s = A1(t)[0]; const godt = s.pointOk === ok && (ok ? s.point > 0 : s.point === 0 && s.stjerner === 0 && s.aabneSpoergsmaal.length + s.kommaFejl.filter(f => f.sikker).length > 0); if (godt) c1OK++; else v3.push("C1 " + t + " pointOk=" + s.pointOk + " point=" + s.point); }
const hvisR = A1("Han løb hurtigere end jeg havde troet, fordi han havde trænet.")[0];
if (!(hvisR.pointHvisRigtigt > 0 && hvisR.stjernerHvisRigtigt > 0)) { v3.push("C1 pointHvisRigtigt mangler"); c1OK--; }
/* sikre fejl: komma mangler foran men efter at-ledsætning; komma mellem grundled og udsagnsled = spørgsmål */
const sikMen = ["Jeg synes at matematik er svært men jeg øver mig.", "Vi tror, at det regner men vi går alligevel."].every(t => A1(t)[0].kommaFejl.some(f => f.ord === "men" && f.sikker));
const grundled = A1("Han kommer, fordi han, kommer i morgen.")[0].kommaFejl.some(f => !f.sikker && /grundled/.test(f.besked));
const lige = A1("Lige da jeg kom ind, ringede telefonen.")[0].struktur === "LS+HS" && A1("Lige da jeg kom ind, ringede telefonen.")[0].dele[0].type === "LS";
if (!sikMen) v3.push("men efter at-ledsætning er ikke sikker fejl");
if (!grundled) v3.push("komma mellem grundled og udsagnsled giver ikke spørgsmål");
if (!lige) v3.push("'Lige da …' er ikke ledsætning først");
const v3OK = blindFalske === 0 && blindSplit === 0 && blindSpm === 0 && blindHit >= 41 && snydOK === SNYD.length && c1OK === c1.length && sikMen && grundled && lige;
afvig.push(...v3);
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
console.log(`Blind+stress (${BL.korrekte.length + ST.length + STRESS_EKSTRA.length} korrekte): falske "forkert" ${blindFalske}, forkerte opdelinger ${blindSplit}, spærrende spørgsmål ${blindSpm}`);
console.log(`Blind fejl fanget:            ${blindHit}/${blindTot} (heraf sikre ${blindSik})   (krav ≥ 41)`);
console.log(`Snyd uden point:              ${snydOK}/${SNYD.length};  C1 (åbne spørgsmål spærrer): ${c1OK}/${c1.length};  men efter at: ${sikMen ? "ok" : "FEJL"};  grundled/udsagnsled: ${grundled ? "ok" : "FEJL"};  Lige da: ${lige ? "ok" : "FEJL"}`);
const bestaaet = v3OK && falskeSikre === 0 && fanget / fejlIalt >= 0.85 && strukturOK / K.length >= 0.9 && multiOK && tom && rang && delOK && ikkeDelt && qOK === qIalt && andreOK === andreIalt;
console.log(bestaaet ? "BESTÅET" : "IKKE BESTÅET");
process.exit(bestaaet ? 0 : 1);
