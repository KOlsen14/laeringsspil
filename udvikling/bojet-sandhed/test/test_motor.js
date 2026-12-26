/* node test_motor.js – sagen og reglerne */
const M = require("../../../bojet-sandhed/motor.js"), assert = require("assert"); const S = M.SAG; let t = 0; const ok = (x, m) => { t++; assert(x, m); };
S.NAETTER.forEach((n, i) => { ok(Object.keys(n.udsagn).length === 6, "6 udsagn"); M.F.forEach(f => { for (const r of [0, 1]) { const d = M.dele(i, f, r); ok(d[1] && !/[{}|]/.test(M.tekst(d)) && /^[A-ZÆØÅ]/.test(M.tekst(d)) && /[.?]$/.test(M.tekst(d)), i + f); } ok(M.tekst(M.dele(i, f, 0)) !== M.tekst(M.dele(i, f, 1)), "to former"); ok(n.udsagn[f].fri, "fri"); }); });
S.SEGL.forEach(b => b.forEach(o => { ok(o.a.length && (o.k || o.s.includes("___"))); o.a.forEach(a => ok(M.seglOk(o, " " + a.toUpperCase() + ". "))); }));
S.ULV.forEach(n => n.sp.forEach(q => { ok(q.s.includes("___")); q.ok.forEach(a => ok(M.ulvSvar(q, a) === "ok", a)); q.roeb.forEach(a => ok(M.ulvSvar(q, a) === "roeb", a)); ok(M.ulvSvar(q, "volapyk") === "form"); }));
const ulve = {}, moenster = {};
for (let i = 0; i < 5000; i++) {
  const G = M.nySag(); ulve[G.ulv] = 1 + (ulve[G.ulv] || 0);
  for (let n = 0; n < 5; n++) { ok(M.F.filter(f => M.orig(G, n, f)).length === 2); if (i % 2) { const m = M.muligheder(G, n); ok(m.length >= 2 && new Set(m).size === m.length); ok(M.aendr(G, n, m[0], m)); ok(!M.aendr(G, n, m[1], m), "kun én ændring pr. nat"); } else M.pcAendr(G, n); }
  ok(Object.keys(G.aendret).length === 5);
  // efter den sidste opklaring er kun ulvens spor (og forfalskninger) åbne
  const aabne = Object.keys(G.slip).filter(x => !M.opklaret(G, 5).includes(x)); ok(aabne.length === 3 && aabne.every(x => x.endsWith("-" + G.ulv)));
  // før sidste nat er mindst to figurer stadig mistænkelige
  const foer = new Set(Object.keys(G.slip).filter(x => +x[0] < 4 && !M.opklaret(G, 4).includes(x)).map(x => x.slice(2))); ok(foer.size >= 2);
  ok(Object.keys(G.aendret).filter(x => x.endsWith(G.ulv)).length <= 1, "skjul højst én gang");
  // perfekt spil
  const p = M.point(G, { ulv: G.ulv, beviser: aabne, forraederRigtig: true }); ok(p.beviser === 45);
  // doven: marker alt → lav sprogscore
  ok([0,1,2,3,4].map(n => M.orig(G, n, G.ulv)).filter(Boolean).length === 3); moenster[[0,1,2,3,4].filter(n => M.orig(G, n, G.ulv)).join("")] = 1;
  const D = M.nySag(); for (let n = 0; n < 5; n++) M.F.forEach(f => M.marker(D, n, f, true, M.type(n, f)));
  const G2 = M.nySag(); M.pcAendr(G2, 0); const x = Object.keys(G2.aendret)[0].slice(2), f0 = M.tekst(M.dele(0, x, M.nu(G2, 0, x))); ok(M.undersoeg(G2, 0, x) === "falsk"); ok(M.tekst(M.dele(0, x, M.nu(G2, 0, x))) !== f0); ok(G2.lys === 4);
}
ok(Object.keys(ulve).length === 6); ok(Object.keys(moenster).length === 10, "ulvens nætter er tilfældige"); { const G = M.nySag(); let n = 0; for (const a of [0, 1]) M.F.forEach(f => { if (M.undersoeg(G, a, f)) n++; }); ok(n === 4 && G.lys === 1); }
{ const G = M.nySag(); const r = M.protokol(G, 0, 0); ok(!JSON.stringify(r).includes("aendret")); }
console.log("BESTÅET:", t, "tjek. Ulven fordelt:", ulve);
