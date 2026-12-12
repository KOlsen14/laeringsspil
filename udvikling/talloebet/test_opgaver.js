/* node test_opgaver.js – tjekker 3000 porte og 3000 quest-opgaver pr. niveau */
const O = require("../../talloebet/opgaver.js");
let fails = 0; const bad = (m, g) => { if (fails++ < 25) console.log("FEJL", m, JSON.stringify(g)); };
const rules = {"Lige tal": n => n % 2 === 0, "Ulige tal": n => n % 2 === 1};
for (let lv = 1; lv <= 7; lv++) {
  const cats = new Set();
  for (let i = 0; i < 3000; i++) {
    const th = O.themes(lv); const t = th[i % th.length]; const g = t.gen(); cats.add(g.cat);
    if (g.labels.length !== 3 || new Set(g.labels).size !== 3) bad(`lv${lv} ${t.navn} labels`, g);
    if (!(g.correct >= 0 && g.correct < 3)) bad(`lv${lv} ${t.navn} correct`, g);
    if (g.labels.some(l => /NaN|undefined|Infinity/.test(l))) bad(`lv${lv} label NaN`, g);
    if (lv <= 5 && g.labels.some(l => l.startsWith("−")) && g.cat !== "Negative tal") bad(`lv${lv} negativt tal`, g);
    if (g.kind === "facit") { const a = g.right.includes("□") ? g.right.match(/□ = ([^,]+),/)[1] : g.right.split(" = ").pop(); if (g.labels[g.correct] !== a) bad("facit", g); }
    if (rules[t.navn]) { const ok = g.labels.map(l => rules[t.navn](O.parse(l))); if (ok.filter(Boolean).length !== 1 || !ok[g.correct]) bad("regel " + t.navn, g); }
    if (t.navn === "Tabellen" || t.navn === "5-tabellen") { const m = +g.sign.match(/\d+/)[0]; const ok = g.labels.map(l => O.parse(l) % m === 0); if (ok.filter(Boolean).length !== 1 || !ok[g.correct]) bad("tabel", g); }
    if (t.navn === "Primtal") { const pr = n => { if (n < 2) return false; for (let f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; }; const ok = g.labels.map(l => pr(O.parse(l))); if (ok.filter(Boolean).length !== 1 || !ok[g.correct]) bad("prim", g); }
    if (t.navn === "Afrunding") { const T = +g.sign.match(/\d+/)[0]; const ok = g.labels.map(l => Math.round(O.parse(l) / 10) * 10 === T); if (ok.filter(Boolean).length !== 1 || !ok[g.correct]) bad("afrund", g); }
    if (["Største tal", "Decimaltal"].includes(t.navn) && g.kind === "regel") { const v = g.labels.map(O.parse); if (Math.max(...v) !== v[g.correct]) bad("største", g); }
    if (t.navn === "Under nul") { const v = g.labels.map(O.parse); if (Math.min(...v) !== v[g.correct]) bad("mindste", g); }
    if (t.navn === "Kvadrattal" && g.kind === "regel") { const ok = g.labels.map(l => { const n = O.parse(l); return Math.round(Math.sqrt(n)) ** 2 === n; }); if (ok.filter(Boolean).length !== 1 || !ok[g.correct]) bad("kvadrat", g); }
    if (t.navn === "Større end") { const X = +g.sign.match(/\d+/)[0]; const ok = g.labels.map(l => O.parse(l) > X); if (ok.filter(Boolean).length !== 1 || !ok[g.correct]) bad("større end", g); }
    // sværhedsloft til hovedregning: største tal i opgaven pr. niveau
    const MAX = {1: 21, 2: 110, 3: 110, 4: 110, 5: 1000};
    if (MAX[lv]) { const nums = (g.prompt + " " + g.labels.join(" ")).match(/\d+/g).map(Number); if (Math.max(...nums) > MAX[lv]) bad(`lv${lv} tal over ${MAX[lv]}`, g); }
    const q = O.quest(lv, {"+": 1});
    if (!isFinite(q.a) || O.parse(O.fmt(q.a)) !== Math.round(q.a * 1000) / 1000) bad(`quest lv${lv}`, q);
    if (lv <= 5 && q.a < 0) bad("quest negativ", q);
    if (Math.round(q.a * 1000) !== q.a * 1000 && Math.abs(Math.round(q.a * 1000) - q.a * 1000) > 1e-6) bad("quest decimaler", q);
  }
  console.log(`niveau ${lv}: ${[...cats].join(", ")} · ops ${O.ops(lv).join(" ")}`);
}
for (const [t, v] of [["2,5", 2.5], ["-3", -3], ["−3", -3], (" 12 ".length ? [" 12 ", 12] : []), ["abc", NaN]]) { const r = O.parse(t); if (!(r === v || (isNaN(v) && isNaN(r)))) bad("parse " + t, r); }
for (let lv = 1; lv <= 7; lv++) for (let i = 0; i < 6; i++) { const th = O.themes(lv); const g = th[i % th.length].gen(); if (i < 2) console.log(`  L${lv} ${g.prompt} | ${g.labels.join(" / ")} | ${g.right}`); }
console.log(fails ? `${fails} FEJL` : "ALT OK");
process.exit(fails ? 1 : 0);
