/* Bøjet sandhed – reglerne. Ren logik uden skærm og net, så den kan testes med node. */
(function (root) {
"use strict";
const SAG = typeof module !== "undefined" ? require("./sag.js") : root.SAG;
const F = SAG.FIGURER.map(f => f.id), N = SAG.NAETTER.length;
const k = (n, f) => n + "-" + f;
const bland = (a, r = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* Hver sag trækkes på ny: Hver nat bruger to figurer en røbende form. Ulven gør det tre tilfældige nætter. De uskyldiges
   spor bliver opklaret (op = nat-indeks; 5 = før dommen), og før sidste nat er der altid mindst to mistænkte tilbage. */
function nySag(r = Math.random, undgaa) {
  let ulv; do ulv = F[Math.floor(r() * 6)]; while (ulv === undgaa);
  const andre = F.filter(f => f !== ulv);
  for (;;) {
    const naetter = bland([0, 1, 2, 3, 4], r).slice(0, 3), slip = {}, antal = {}; let ok = true;
    for (let n = 0; n < N; n++) {
      let mangler = 2; if (naetter.includes(n)) { slip[k(n, ulv)] = { op: null }; mangler--; }
      for (const f of bland(andre, r)) { if (!mangler) break; if ((antal[f] || 0) >= 2) continue; antal[f] = (antal[f] || 0) + 1; mangler--; const tidligst = Math.min(n + 2, 5); slip[k(n, f)] = { op: tidligst + Math.floor(r() * (6 - tidligst)) }; }
      if (mangler) ok = false;
    }
    const e = Object.entries(slip), foer = new Set(e.filter(([x, s]) => +x[0] < 4 && !(s.op !== null && s.op <= 4)).map(([x]) => x.slice(2)));
    const nyt = [0, 1, 2, 3, 4].every(n => e.some(([x]) => +x[0] === n && type(n, x.slice(2)) === SAG.NAETTER[n].laer)); /* nattens nye slags spor skal kunne findes */
    if (ok && nyt && foer.size >= 2 && e.filter(([, s]) => s.op === 5).length <= 4 && [2, 3, 4].every(n => e.filter(([, s]) => s.op === n).length <= 3)) return { ulv, slip, aendret: {}, tjekket: {}, fund: {}, fejl: [], lys: 5, skjult: false };
  }
}
const udsagn = (n, f) => SAG.NAETTER[n].udsagn[f];
const type = (n, f) => udsagn(n, f).type || SAG.NAETTER[n].laer;
/* sætningen delt i [før, form, efter] */
function dele(n, f, roeb) {
  const m = udsagn(n, f).s.match(/^(.*)\{(.+)\|(.+)\}(.*)$/);
  return [m[1], roeb ? m[3] : m[2], m[4]];
}
const orig = (G, n, f) => !!G.slip[k(n, f)];
/* den form, spillerne ser lige nu: en ændring gælder, til udsagnet er undersøgt */
const nu = (G, n, f) => orig(G, n, f) !== (!!G.aendret[k(n, f)] && !G.tjekket[k(n, f)]);
const tekst = d => d.join("");

/* forræderens valg: to uskyldige kan mistænkeliggøres, og én gang kan ulvens spor skjules */
function muligheder(G, n, r = Math.random) {
  const rene = F.filter(f => f !== G.ulv && !orig(G, n, f));
  const foer = rene.filter(f => Object.keys(G.aendret).some(x => x.endsWith("-" + f)));
  const ud = bland(foer, r).slice(0, 1); bland(rene, r).forEach(f => { if (ud.length < 2 && !ud.includes(f)) ud.push(f); });
  if (orig(G, n, G.ulv) && !G.skjult) ud.push(G.ulv);
  return bland(ud, r);
}
function aendr(G, n, f, tilladt) {
  if (tilladt && !tilladt.includes(f)) return false;
  if (!F.includes(f) || F.some(x => G.aendret[k(n, x)])) return false;
  G.aendret[k(n, f)] = true; if (f === G.ulv) G.skjult = true; return true;
}
/* tilfældig computer-forræder: skjuler kun sjældent */
function pcAendr(G, n, r = Math.random) { const m = muligheder(G, n, r).filter(f => f !== G.ulv || r() < 0.34); return aendr(G, n, m[0] || F.find(f => f !== G.ulv && !orig(G, n, f))); }

function undersoeg(G, n, f) {
  const x = k(n, f);
  if (G.tjekket[x] || G.lys <= 1) return null;
  const falsk = !!G.aendret[x];
  G.lys--; G.tjekket[x] = falsk ? "falsk" : "aegte";
  if (falsk && G.fund[x]) delete G.fund[x];
  return G.tjekket[x];
}
/* er ordet (tegnposition) inde i den røbende form? */
function marker(G, n, f, iForm, t, hvem) {
  const x = k(n, f), ty = SAG.TYPER[type(n, f)], d = dele(n, f, nu(G, n, f));
  if (G.fund[x]) return { ok: true, igen: true, tekst: "Sporet står allerede i bevisbogen." };
  if (!nu(G, n, f)) { G.fejl.push({ x, t: type(n, f), hvem }); return { ok: false, tekst: iForm ? ty.nej(d[1]) : "Det ord røber ikke noget. Sammenlign med det, alle ved." }; }
  if (!iForm) { G.fejl.push({ x, t: type(n, f), hvem }); return { ok: false, naer: true, tekst: "Der er noget galt, men ikke i det ord. Læs sætningen højt igen." }; }
  if (t !== type(n, f)) { G.fejl.push({ x, t: type(n, f), hvem }); return { ok: false, naer: true, tekst: "Du har fundet det rigtige ord, men det røber noget andet. Prøv igen." }; }
  G.fund[x] = { hvem }; return { ok: true, tekst: ty.ok(d[1]) };
}
/* forklaringer, der er kommet frem ved begyndelsen af nat n (n = 5: før dommen) */
const opklaret = (G, n) => Object.entries(G.slip).filter(([, s]) => s.op !== null && s.op <= n).map(([x]) => x);
const nyeOpklaringer = (G, n) => Object.entries(G.slip).filter(([, s]) => s.op === n).map(([x]) => { const [a, f] = x.split("-"); return { nat: +a, fig: f, form: dele(+a, f, true)[1], tekst: udsagn(+a, f).fri }; });

/* protokollen, som spillerne må se: aldrig, om et uundersøgt udsagn er falsk */
function protokol(G, tilNat, natNu) {
  const op = opklaret(G, natNu), ud = [];
  for (let n = 0; n <= tilNat; n++) for (const f of F) {
    const x = k(n, f);
    ud.push({ x, nat: n, fig: f, d: dele(n, f, nu(G, n, f)), tjek: G.tjekket[x] || null, fund: !!G.fund[x], op: op.includes(x) && nu(G, n, f) ? udsagn(n, f).fri : null });
  }
  return ud;
}
function point(G, dom) {
  const rigtige = [...new Set(dom.beviser || [])].slice(0, 3).filter(x => x.endsWith("-" + G.ulv) && G.slip[x]);
  const alle = Object.keys(G.slip).filter(x => nu(G, +x.split("-")[0], x.split("-")[1]));
  const fundne = Object.keys(G.fund).filter(x => G.slip[x]).length;
  const p = { beviser: rigtige.length * 15, ulv: dom.ulv === G.ulv ? 15 : 0, forraeder: dom.forraederRigtig ? 15 : 0,
    sprog: Math.round(20 * fundne / Math.max(1, alle.length + G.fejl.length * 0.5)), lys: G.lys };
  p.i_alt = p.beviser + p.ulv + p.forraeder + p.sprog + p.lys; p.antalBeviser = rigtige.length;
  return p;
}
/* opsamling pr. slags spor: fundet / i alt (kun ægte spor, der kunne ses) + forkerte markeringer */
function opsamling(G) {
  const o = {}; Object.keys(SAG.TYPER).forEach(t => o[t] = { fundet: 0, alle: 0, fejl: 0 });
  for (let n = 0; n < N; n++) for (const f of F) if (nu(G, n, f)) { const e = o[type(n, f)]; e.alle++; if (G.fund[k(n, f)]) e.fundet++; }
  G.fejl.forEach(e => o[e.t].fejl++);
  return o;
}
const rens = s => String(s || "").toLowerCase().normalize("NFC").replace(/[.,!?"«»]/g, " ").replace(/\s+/g, " ").trim();
const seglOk = (o, s) => o.a.includes(rens(s));
function ulvSvar(sp, s) { const x = rens(s); return sp.ok.includes(x) ? "ok" : sp.roeb.includes(x) ? "roeb" : "form"; }

const api = { SAG, F, N, k, bland, nySag, dele, orig, nu, type, tekst, muligheder, aendr, pcAendr, undersoeg, marker, opklaret, nyeOpklaringer, protokol, point, opsamling, rens, seglOk, ulvSvar };
if (typeof module !== "undefined") module.exports = api; else root.Motor = api;
})(typeof self !== "undefined" ? self : this);
