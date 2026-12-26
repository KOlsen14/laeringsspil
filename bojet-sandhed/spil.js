/* Bøjet sandhed – skærm, vært og net.
   Én elev er vært: værtens browser kører reglerne (motor.js) og sender en fælles tilstand V (signeret) til alle og en
   privat tilstand P (krypteret, sikker.js) til hver spiller. Alene-spillet er det samme med én spiller og uden net. */
(function () {
"use strict";
const M = Motor, S = M.SAG, N = M.N, $ = s => document.querySelector(s), app = $("#app"), lag = $("#lag"), Lyd = Rum.Lyd;
const FIG = Object.fromEntries(S.FIGURER.map(f => [f.id, f])), TY = Object.keys(S.TYPER);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SB_URL = "https://atgbqpsfecvdxnnbkjlr.supabase.co", SB_KEY = "sb_publishable_bL-h6Wm71eNQvtD1PavIlQ_z7U6CakZ";
const lager = { hent(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, gem(k, v) { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const nytId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36).padStart(2, "0")).join("");
let toastT; const toast = t => { const e = $("#toast"); e.textContent = t; e.classList.add("vis"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("vis"), 3800); };
const liste = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " og " + a[a.length - 1];

/* ============================================================ VÆRTEN */
let H = null, VK = null, sb = null, chUd = null, chInd = null, sendK = Promise.resolve(), sidsteUdsendt = 0;
const online = () => H.spillere.filter(s => !s.off);
const spiller = id => H.spillere.find(s => s.id === id);
function nyVaert(solo, id, navn) {
  H = { kode: solo ? null : String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000), solo, vaert: id, spillere: [{ id, navn, set: Date.now() }], fase: "lobby", nat: 0, runde: 0,
    faerdig: {}, breve: {}, valg: {}, forr: null, mist: {}, gaet: {}, ack: {}, svar: {}, doemt: {}, dom: {}, G: null, res: null, v: 1, pv: {}, P: {}, tid: Date.now(), uafgjort: 0 };
}
function start() {
  const sidste = H.G && H.G.ulv; H.G = M.nySag(Math.random, sidste); H.res = null; H.mist = {}; H.gaet = {}; H.svar = {}; H.doemt = {}; H.dom = {}; H.uafgjort = 0;
  H.spillere = H.spillere.filter(s => !s.off); H.forr = online().length >= 3 ? M.bland(online())[0].id : "pc"; H.nat = 0; fase("rolle");
}
function fase(f) {
  H.fase = f; H.faerdig = {}; H.runde++; H.tid = Date.now(); H.svar = {}; H.forslag = null;
  if (f === "segl") { H.valg = {}; if (H.forr !== "pc") H.valg[H.forr] = M.muligheder(H.G, H.nat); }
  if (f === "vidner") {
    if (!Object.keys(H.G.aendret).some(x => x.startsWith(H.nat + "-"))) { const fs = H.forr !== "pc" && spiller(H.forr); if (!fs || fs.off) M.pcAendr(H.G, H.nat); }
    H.breve = {}; fordel(M.bland(M.F));
  }
  if (f === "raad") Object.keys(H.breve).forEach(i => H.breve[i] = []);
  if (f === "dom") H.dom = {};
}
function fordel(figs) { const on = M.bland(online()); if (!on.length) return; figs.forEach(f => { on.sort((a, b) => (H.breve[a.id] || []).length - (H.breve[b.id] || []).length); (H.breve[on[0].id] = H.breve[on[0].id] || []).push(f); }); }
const NAESTE = { rolle: "hyl", hyl: "segl", segl: "vidner", vidner: "raad" };
function videre() {
  if (NAESTE[H.fase]) return fase(NAESTE[H.fase]);
  if (H.fase === "raad") { if (H.nat < N - 1) { H.nat++; H.mist = {}; return fase("hyl"); } H.nat = N - 1; return fase("dom"); }
  if (H.fase === "dom") afgoer();
}
function tjekVidere() { if (["lobby", "slut"].includes(H.fase)) return; const on = online(); if (on.length && on.every(s => H.faerdig[s.id])) videre(); }
const antalBeviser = () => H.solo ? 3 : Math.max(1, Math.ceil(3 / Math.max(1, online().length - (H.forr === "pc" ? 0 : 1))));
function afgoer() {
  const st = {}, D = Object.entries(H.dom).filter(([i]) => spiller(i)); D.forEach(([, d]) => st[d.ulv] = (st[d.ulv] || 0) + 1);
  if (!D.length) { H.faerdig = {}; return; }
  const max = Math.max(...Object.values(st)), top = Object.keys(st).filter(f => st[f] === max);
  if (top.length > 1 && H.uafgjort < 1) { H.uafgjort++; H.stemmer = st; fase("dom"); return; }
  const ulv = top.length > 1 ? M.bland(top)[0] : top[0], bev = {};
  D.filter(([i]) => i !== H.forr).forEach(([, d]) => d.bev.forEach(x => bev[x] = (bev[x] || 0) + 1));
  /* gruppens tre stærkeste: flest stemmer; ved lige mange tæller dem, der peger på den anklagede */
  const beviser = Object.keys(bev).sort((a, b) => bev[b] - bev[a] || (b.endsWith(ulv) - a.endsWith(ulv))).slice(0, 3);
  const eft = D.filter(([i]) => i !== H.forr), gaetOk = eft.filter(([, d]) => d.forr === H.forr).length;
  const forraederRigtig = H.forr === "pc" ? Object.values(H.G.tjekket).includes("falsk") : gaetOk * 2 > eft.length;
  const G = H.G;
  H.res = { ulv: G.ulv, valgt: ulv, lod: top.length > 1, beviser, forr: H.forr, forrNavn: H.forr === "pc" ? null : (spiller(H.forr) || {}).navn, forraederRigtig, point: M.point(G, { ulv, beviser, forraederRigtig }),
    aendret: Object.keys(G.aendret), tjekket: G.tjekket, slip: G.slip, ops: M.opsamling(G), gaet: H.gaet };
  H.fase = "slut"; H.runde++; H.faerdig = {};
}
/* en handling fra en spiller. Alt kontrolleres her – klienten kan ikke give sig selv noget. */
function handling(id, m) {
  const s = spiller(id); if (!s || !H) return;
  if (m.seq !== undefined) { if (!(m.seq > (H.ack[id] || 0))) return; H.ack[id] = m.seq; }
  const G = H.G, klar = m.runde === H.runde;
  if (m.t === "klar" && klar && !["segl", "vidner", "dom", "lobby", "slut"].includes(H.fase) && (H.fase !== "raad" || H.mist[id])) H.faerdig[id] = true;
  if (m.t === "fortryd" && klar && H.fase === "raad") delete H.faerdig[id];
  if (m.t === "segl" && klar && H.fase === "segl" && !H.faerdig[id] && FIG[m.fig]) {
    if (id === H.forr) { if (!M.aendr(G, H.nat, m.fig, H.valg[id])) return aendret(); } else (H.gaet[id] = H.gaet[id] || {})[H.nat] = m.fig;
    H.faerdig[id] = true;
  }
  if (["mark", "intet"].includes(m.t) && G && ["vidner", "raad", "dom"].includes(H.fase) && typeof m.x === "string") {
    const [a, f] = m.x.split("-"), n = +a; if (!FIG[f] || !(n >= 0 && n <= H.nat)) return;
    const min = H.fase === "vidner" && n === H.nat; if (min && !(H.breve[id] || []).includes(f)) return;
    if (m.t === "intet") { if (min) { H.doemt[m.x] = true; } }
    else {
      const d = M.dele(n, f, M.nu(G, n, f)), ant = t => t.trim() ? t.trim().split(/\s+/).length : 0, i0 = ant(d[0]), inde = m.i >= i0 && m.i < i0 + ant(d[1]);
      const r = M.marker(G, n, f, inde, m.type, id); if (min && !r.naer) H.doemt[m.x] = true;
      H.svar[id] = { x: m.x, ok: r.ok, naer: !!r.naer, tekst: r.tekst };
    }
    brevKlar();
  }
  if (["tjek", "tjekJa", "tjekNej"].includes(m.t) && H.fase === "raad" && typeof m.x === "string") {
    const [a, f] = m.x.split("-"), gyldig = FIG[f] && +a >= 0 && +a <= H.nat && !G.tjekket[m.x] && G.lys > 1, fo = H.forslag;
    if (m.t === "tjekNej" && fo && fo.x === m.x) H.forslag = null;
    else if (gyldig && m.t === "tjek" && online().length > 1) { H.forslag = { x: m.x, af: id }; }
    else if (gyldig && (m.t === "tjek" || (m.t === "tjekJa" && fo && fo.x === m.x && fo.af !== id))) { const r = M.undersoeg(G, +a, f); H.forslag = null; if (r) { H.besked = { n: (H.besked ? H.besked.n : 0) + 1, x: m.x, r, af: s.navn }; H.faerdig = {}; } }
  }
  if (m.t === "mist" && H.fase === "raad" && FIG[m.fig]) { H.mist[id] = H.mist[id] === m.fig ? null : m.fig; if (!H.mist[id]) delete H.faerdig[id]; }
  if (m.t === "dom" && klar && H.fase === "dom" && FIG[m.ulv] && Array.isArray(m.bev)) { H.dom[id] = { ulv: m.ulv, bev: [...new Set(m.bev.filter(x => typeof x === "string"))].slice(0, antalBeviser()), forr: typeof m.forr === "string" ? m.forr : null }; H.faerdig[id] = true; }
  if (m.t === "skub" && klar && H.faerdig[id] && Date.now() - H.tid > (id === H.vaert ? 40000 : 60000)) videre();
  if (id === H.vaert) {
    if (m.t === "start" && (H.fase === "lobby" || H.fase === "slut") && (H.solo || online().length >= 2)) start();
  }
  tjekVidere(); aendret();
}
function brevKlar() { if (H.fase !== "vidner") return; H.spillere.forEach(s => { if ((H.breve[s.id] || []).every(f => H.doemt[M.k(H.nat, f)])) H.faerdig[s.id] = true; else delete H.faerdig[s.id]; }); }
function aendret() { if (H.fase === "vidner") brevKlar(); if (H.fase === "vidner") tjekVidere(); H.v++; lager.gem("bs-vaert", H); ud(true); }
/* det alle må se */
function visFaelles() {
  const G = H.G, vis = ["hyl", "segl", "vidner"].includes(H.fase) ? H.nat - 1 : H.nat, o = { v: H.v, kode: H.kode, solo: H.solo, vaert: H.vaert, fase: H.fase, nat: H.nat, runde: H.runde, tid: Date.now() - H.tid,
    spillere: H.spillere.map(s => ({ id: s.id, navn: s.navn, off: !!s.off })), faerdig: Object.keys(H.faerdig), ack: H.ack, svar: H.svar, forrPc: H.forr === "pc" };
  if (G && H.fase !== "lobby") Object.assign(o, { lys: G.lys, mist: H.mist, forslag: H.forslag || null, besked: H.besked || null, protokol: H.fase === "rolle" ? [] : M.protokol(G, vis, H.fase === "dom" || H.fase === "slut" ? N : H.nat), nye: M.nyeOpklaringer(G, H.fase === "dom" ? N : H.nat), antBev: antalBeviser(), uafgjort: H.uafgjort, stemmer: H.uafgjort ? H.stemmer : null, res: H.fase === "slut" ? H.res : null });
  return o;
}
function visPrivat(id) {
  const G = H.G, o = { runde: H.runde }; if (!G || H.fase === "lobby") return o;
  o.rolle = id === H.forr ? "forraeder" : "efterforsker"; if (id === H.forr) o.ulv = G.ulv;
  if (H.fase === "segl" && id === H.forr) o.valg = (H.valg[id] || []).map(f => ({ fig: f, foer: M.dele(H.nat, f, M.orig(G, H.nat, f)), efter: M.dele(H.nat, f, !M.orig(G, H.nat, f)) }));
  if (H.fase === "vidner") o.breve = (H.breve[id] || []).map(f => ({ x: M.k(H.nat, f), nat: H.nat, fig: f, d: M.dele(H.nat, f, M.nu(G, H.nat, f)), fund: !!G.fund[M.k(H.nat, f)], doemt: !!H.doemt[M.k(H.nat, f)] }));
  return o;
}
function ud(straks) {
  if (!H) return; const V = visFaelles();
  H.spillere.forEach(s => { const p = JSON.stringify(visPrivat(s.id)); if (H.P[s.id] !== p) { H.P[s.id] = p; H.pv[s.id] = (H.pv[s.id] || 0) + 1; if (s.id !== H.vaert) sendPrivat(s.id); } });
  if (!H.solo && VK && chUd) { sidsteUdsendt = Date.now(); const ch = chUd; sendK = sendK.then(() => VK.pak(V)).then(p => ch.send({ type: "broadcast", event: "m", payload: p })).catch(() => { }); }
  modtag(V, Object.assign(JSON.parse(H.P[H.vaert]), { pv: H.pv[H.vaert] }));
}
function sendPrivat(id) { if (!VK || !chUd || !H.P[id]) return; const ch = chUd, o = Object.assign(JSON.parse(H.P[id]), { pv: H.pv[id] }); o.fyld = "x".repeat(Math.max(0, 2400 - new TextEncoder().encode(JSON.stringify(o)).length)); /* samme længde til alle, så rollen ikke kan aflæses */ VK.lukTil(id, o).then(p => p && ch.send({ type: "broadcast", event: "p", payload: Object.assign(p, { til: id }) })).catch(() => { }); }
async function vaertNet(gemt) {
  if (!window.supabase || !window.Sikker) return setTimeout(() => vaertNet(gemt), 200);
  VK = await Sikker.vaert(gemt); H.krypto = VK.jwk; lager.gem("bs-vaert", H);
  sb = sb || supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });
  chUd = sb.channel("bojet-" + H.kode, { config: { broadcast: { self: false } } }).subscribe();
  chInd = sb.channel("bojet-" + H.kode + "-ind", { config: { broadcast: { self: false } } });
  chInd.on("broadcast", { event: "m" }, async ({ payload }) => {
    const m = await VK.aabn(payload, id => { const s = H && spiller(id); return s ? s.jwk : null; }, () => H && ((H.fase === "lobby" && H.spillere.length < 5) || H.spillere.some(s => s.off)));
    if (!m || !H) return; let s = spiller(m.id);
    if (!s) {
      const gl = m.t === "hej" && m.__jwk && H.fase !== "lobby" && H.spillere.find(x => x.off && x.navn.toLowerCase() === String(m.navn || "").trim().toLowerCase());
      if (gl) { H = JSON.parse(JSON.stringify(H).split(gl.id).join(m.id)); s = spiller(m.id); s.jwk = m.__jwk; s.off = false; s.set = Date.now(); H.ack[m.id] = 0; H.P[m.id] = ""; return aendret(); }
      if (m.t !== "hej" || H.fase !== "lobby" || H.spillere.length >= 5 || !m.__jwk) return;
      let navn = String(m.navn || "").trim().slice(0, 14) || "Gæst", n = navn, i = 2; while (H.spillere.some(x => x.navn.toLowerCase() === n.toLowerCase())) n = navn.slice(0, 12) + " " + i++;
      s = { id: m.id, navn: n, jwk: m.__jwk }; H.spillere.push(s); s.set = Date.now(); return aendret();
    }
    const var_off = s.off; s.set = Date.now(); s.off = false;
    if (m.t === "ping" || m.t === "hej") { if (var_off) { aendret(); } if (m.pv !== H.pv[s.id]) sendPrivat(s.id); return; }
    if (m.t === "farvel") { s.off = true; s.set = 0; if (H.fase === "lobby") H.spillere = H.spillere.filter(x => x !== s); mistet(s); return aendret(); }
    if (var_off) H.v++; handling(s.id, m);
  }).subscribe(st => { if (st === "SUBSCRIBED") ud(); });
}
function mistet(s) { if (H.fase === "vidner") { const f = (H.breve[s.id] || []).filter(f => !H.doemt[M.k(H.nat, f)]); H.breve[s.id] = (H.breve[s.id] || []).filter(x => !f.includes(x)); fordel(f); brevKlar(); } tjekVidere(); }
setInterval(() => { if (!H || H.solo) return; let ny = false; H.spillere.forEach(s => { if (s.id !== H.vaert && !s.off && Date.now() - s.set > 20000) { s.off = true; ny = true; mistet(s); } }); if (ny) aendret(); else if (Date.now() - sidsteUdsendt > (H.fase === "lobby" ? 1400 : 5000)) ud(); }, 1500);

/* ============================================================ KLIENTEN */
let V = null, P = { pv: 0 }, U = {}, mig = null, D = null, koe = [], seq = 0, sidstV = 0;
function gor(m) { m.runde = V.runde; if (H) { m.seq = (H.ack[mig] || 0) + 1; handling(mig, m); } else { m.seq = ++seq; koe.push({ m, sendt: 0 }); D.gem(); pump(); if (["klar", "segl", "intet", "mark", "dom"].includes(m.t)) { document.querySelectorAll(".perg button").forEach(b => b.disabled = true); pergK = ""; } } }
function pump() { if (!D || !koe.length) return; const e = koe[0]; if (Date.now() - e.sendt > 2200) { e.sendt = Date.now(); D.send(e.m); } }
setInterval(pump, 500);
function modtag(v, p) {
  if (p && p.pv >= (P.pv || 0)) P = p;
  if (v) { if (V && v.v < V.v && v.kode === V.kode) return; const gl = V; V = v; sidstV = Date.now();
    if (!H && v.ack) { const a = v.ack[mig] || 0; if (a > seq) seq = a; koe = koe.filter(e => e.m.seq > a); pump(); }
    if (!gl || gl.runde !== v.runde) nyFase(gl); if (v.besked && (!gl || !gl.besked || gl.besked.n !== v.besked.n)) { if (gl) { Lyd.pust(); toast(`Udsagnet er undersøgt. ${v.besked.r === "falsk" ? "Det var forfalsket!" : "Det er ægte."}`); } }
  }
  if (V) tegn();
}
function nyFase(gl) { U = {}; if (V.fase === "hyl") setTimeout(() => Lyd.hyl(), 300); if (V.fase === "slut") setTimeout(() => Lyd.hyl(), 2600); if (V.fase === "vidner") Lyd.segl(); }
async function deltag(kode, navn, gemt) {
  if (!window.supabase || !window.Sikker) return setTimeout(() => deltag(kode, navn, gemt), 200);
  const sk = await Sikker.deltager(gemt && gemt.dk); if (gemt && gemt.vk) await sk.laasVaert(gemt.vk);
  mig = gemt ? gemt.id : nytId(); seq = gemt ? gemt.seq || 0 : 0; koe = []; V = null; P = { pv: 0 };
  sb = sb || supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });
  const ch = sb.channel("bojet-" + kode, { config: { broadcast: { self: false } } }), ind = sb.channel("bojet-" + kode + "-ind", { config: { broadcast: { self: false } } });
  let kaede = Promise.resolve();
  D = { kode, navn, ch, ind, start: Date.now(), gem() { lager.gem("bs-elev", { kode, navn, id: mig, dk: sk.jwk, vk: sk.vaertNoegle(), seq }); },
    send(o) { if (sk.klar) kaede = kaede.then(() => sk.lukket(mig, o)).then(m => ind.send({ type: "broadcast", event: "m", payload: m })).catch(() => { }); }, sk };
  const d = D;
  ch.on("broadcast", { event: "m" }, async ({ payload }) => { const o = await sk.bekraeft(payload); if (!o || D !== d) return; if (o.lukket) return vaertVaek("Værten har lukket spillet."); const inde = o.spillere.some(s => s.id === mig); d.sidst = Date.now(); if (d.vaek) { d.vaek = false; lukLag(); }
      if (!inde) { if (d.inde) { toast("Du er ikke længere med i spillet."); return forlad(); } if (o.fase !== "lobby") { if (!d.afvist) { d.afvist = Date.now(); app.innerHTML = `<main class="forside"><div class="boks"><h2>Spillet er allerede i gang</h2><p>Var du med før? Vent her. Du får din plads igen, hvis du skrev samme kaldenavn.</p><button class="knap stille" data-g="forlad">Afbryd</button></div></main>`; } if (Date.now() - (d.hej || 0) > 3000) { d.hej = Date.now(); d.send({ t: "hej", navn }); } return; } if (o.spillere.length >= 5) { toast("Gruppen er fuld (højst 5)."); return forlad(); } if (Date.now() - (d.hej || 0) > 1500) { d.hej = Date.now(); d.send({ t: "hej", navn }); } return; }
      if (!d.inde) { d.inde = true; d.gem(); d.send({ t: "ping", pv: P.pv }); } modtag(o); })
    .on("broadcast", { event: "p" }, async ({ payload }) => { if (!payload || payload.til !== mig) return; const o = await sk.aabnFra(payload); if (o && D === d) modtag(null, o); }).subscribe();
  d.t = setInterval(() => { if (D !== d) return clearInterval(d.t); if (d.inde) d.send({ t: "ping", pv: P.pv }); if (!d.inde && Date.now() - d.start > 15000 && !d.sagt) { d.sagt = 1; toast("Jeg kan ikke finde spillet. Tjek koden, og at den, der oprettede, stadig har siden åben."); }
    const tavs = d.inde ? Date.now() - d.sidst : 0; if (tavs > 30000) vaertVaek("Der er ingen forbindelse til værten"); else if (tavs > 16000) toast("Ingen forbindelse til værten. Vent lidt."); }, 6000);
  venter(kode);
}
function vaertVaek(t) { if (!D || D.vaek) return; D.vaek = true; if (V && V.fase === "slut") return; delete lag.dataset.luk; visLag(`<div class="boks"><h2>${t}</h2><p>Kommer værten ikke tilbage, må I oprette et nyt spil.</p><div class="raekke"><button class="knap" data-g="forlad">Til forsiden</button><button class="knap stille" data-g="luk">Vent lidt endnu</button></div></div>`); }
function forlad() { if (D) { try { if (D.inde) D.send({ t: "farvel" }); const { ch, ind } = D; setTimeout(() => { sb.removeChannel(ch); sb.removeChannel(ind); }, 600); } catch (e) { } } if (chUd) { const a = chUd, b = chInd; if (H && VK) VK.pak({ v: H.v + 1, lukket: true, kode: H.kode, spillere: [] }).then(p => a.send({ type: "broadcast", event: "m", payload: p })).catch(() => { }); setTimeout(() => { sb.removeChannel(a); sb.removeChannel(b); }, 900); chUd = chInd = VK = null; } D = H = V = null; P = { pv: 0 }; koe = []; UL = null; lager.gem("bs-vaert", null); lager.gem("bs-elev", null); lukLag(); forside(); }

/* ============================================================ SKÆRMEN */
let murNoegle = ""; function mur(nat, fase) { const k = nat + "/" + fase; if (k !== murNoegle) { murNoegle = k; $("#mur").innerHTML = Rum.mur(nat, fase); } }
const lysstyrke = n => document.documentElement.style.setProperty("--lyst", [0, .3, .5, .7, .85, 1][n]);
function visLag(h) { lag.innerHTML = h; lag.hidden = false; const b = lag.querySelector("button,input"); b && b.focus(); } function lukLag() { lag.hidden = true; lag.innerHTML = ""; }
lag.addEventListener("click", e => { if (e.target === lag && lag.dataset.luk) lukLag(); });
const lydKnap = () => `<button class="knap stille" data-g="lyd" aria-pressed="${Lyd.til}">Lyd: ${Lyd.til ? "til" : "fra"}</button>`;
function forside() {
  rum3({ nat: 0, maane: 4, fase: "forside", lys: 5, plads: "s0" });
  mur(0, 4); lysstyrke(5);
  app.innerHTML = `<main class="forside"><h1>Bøjet sandhed</h1><p>Seks hætteklædte vidner sidder i borgen. Ét af dem er ulven. Ingen har et ansigt, så du kan kun dømme på sproget.</p>
  <div class="valg3"><button data-g="gruppe"><b>Gruppe</b><span>2–5 elever på hver sin computer. Løs sagen sammen. Er I mindst tre, er én af jer i hemmelighed forræder.</span><small>25–35 minutter</small></button>
  <button data-g="solo"><b>Efterforsker</b><span>Spil alene. Læs vidnerne, saml beviser, og find ulven.</span><small>20–25 minutter</small></button>
  <button data-g="ulv"><b>Ulven</b><span>Spil alene. Abbeden forhører dig. Svar uden at røbe, hvad du ved.</span><small>10 minutter</small></button></div>
  <div class="raekke">${lydKnap()}<button class="knap stille" data-g="grafik">Grafik: ${er3() ? "3D" : "enkel"}</button><a class="knap stille" style="text-decoration:none" href="../">Alle spil</a></div></main>`;
}
function gruppeForm(fejl) {
  app.innerHTML = `<main class="forside"><div class="boks"><h2>Spil i gruppe</h2><label>Dit kaldenavn<input class="felt" id="navn" maxlength="14" autocomplete="off" value="${esc(U.navn || "")}"></label>
  <label>Kode fra den, der har oprettet spillet<input class="felt" id="kode" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 tal"></label><div class="raekke"><button class="knap" data-g="deltag">Deltag</button><button class="knap stille" data-g="opret">Opret et nyt spil</button><button class="knap stille" data-g="hjem">Tilbage</button></div><p class="svar nej" ${fejl ? "" : "hidden"}>${fejl || ""}</p><p style="color:var(--svag);font-size:16px">Den, der opretter, skal have siden åben hele spillet. Sid sammen, men så I ikke kan se hinandens skærme.</p></div></main>`; $("#navn").focus();
}
const venter = kode => app.innerHTML = `<main class="forside"><div class="boks"><h2>Finder spil ${esc(kode)} …</h2><button class="knap stille" data-g="forlad">Afbryd</button></div></main>`;
function lobby() {
  const jeg = V.vaert === mig, n = V.spillere.length;
  app.innerHTML = `<main class="forside"><div class="boks"><h2>Samles ved porten</h2><p>De andre skriver denne kode:</p><div class="kode">${esc(V.kode)}</div><ul class="spl">${V.spillere.map((s, i) => `<li class="${s.off ? "off" : ""}" style="border-color:${pers(i).farve}">${esc(s.navn)}${s.id === mig ? " (dig)" : ""} · ${pers(i).navn}</li>`).join("")}</ul>
  <p>${n < 2 ? "Vent på mindst én mere." : n === 2 ? "To spillere: Computeren er forræderen." : "En af jer bliver forræder. Kun forræderen får det at vide."}</p><div class="raekke">${jeg ? `<button class="knap" data-g="start" ${n < 2 ? "disabled" : ""}>Begynd</button>` : `<p>${esc((V.spillere.find(s => s.id === V.vaert) || {}).navn)} starter spillet.</p>`}<button class="knap stille" data-g="forlad">Forlad</button></div></div></main>`;
}
/* rummet: 3D (bord3d.js), når computeren kan, ellers den flade tegning */
const er3 = () => !!(window.Bord3D && Bord3D.klar); let sidstRum = null;
function rum3(o) { sidstRum = o; if (er3()) Bord3D.opdater(o); }
const skilte3 = () => er3() && Bord3D.skilte();
const pers = i => S.PERSONER[i] || S.PERSONER[0], minNr = () => Math.max(0, V && V.spillere ? V.spillere.findIndex(s => s.id === mig) : 0);
/* figurerne ved bordet */
function bord(o = {}) {
  const spor = {}; (o.protokol || []).forEach(r => { if (r.fund && !r.op && r.tjek !== "falsk") spor[r.fig] = (spor[r.fig] || 0) + 1; });
  const T3 = er3(), figs = o.kun ? S.FIGURER.filter(f => o.kun.includes(f.id)) : S.FIGURER;
  return `${T3 ? '<div class="hul" data-hul></div>' : ""}<div class="bord ${T3 ? "tre" : ""}">${T3 && o.med ? o.med.map((s, i) => s.id === mig || s.off ? "" : `<span class="medsk" data-skilt="s${i}" style="--c:${pers(i).farve}">${esc(s.navn)}</span>`).join("") : ""}${T3 && o.abbed ? `<span class="medsk" data-skilt="abbed" style="--c:#e6d9a8">Abbeden</span>` : ""}${figs.map((f, i) => { const m = o.mist ? Object.entries(o.mist).filter(([i, x]) => x === f.id && V.spillere.some(s => s.id === i && !s.off)) : [];
    return `<button class="fig ${o.valgt === f.id ? "valgt" : ""} ${o.ulv === f.id ? "ulv" : ""}" style="--c:${f.farve}" data-fig="${f.id}" data-skilt="${f.id}" aria-label="${f.navn}${spor[f.id] ? ", " + spor[f.id] + " åbne spor" : ""}" ${o.laast ? "disabled" : ""}>${T3 ? "" : Rum.figur(f, i)}${spor[f.id] ? `<span class="gl">${"<i></i>".repeat(spor[f.id])}</span>` : ""}${o.breve && o.breve.includes(f.id) ? '<span class="brev"></span>' : ""}${m.length ? `<span class="mist">${m.map(([id]) => `<b>${o.solo ? "Mistænkt" : esc((V.spillere.find(s => s.id === id) || {}).navn || "")}</b>`).join("")}</span>` : ""}<span class="sk">${f.navn}</span></button>`; }).join("")}</div>`;
}
const lysraekke = n => `<div class="lysrk ${er3() ? "kunlaes" : ""}" role="img" aria-label="${n} af 5 lys brænder">${[0, 1, 2, 3, 4].map(i => Rum.lys(i, [2, 1, 3, 0, 4].indexOf(i) < n)).join("")}</div>`;
const FASER = { hyl: "Hylet", segl: "Seglet", vidner: "Vidnerne", raad: "Rådet" };
function saetning(d, o = {}) { const a = o.a, mk = o.mark; let i = 0; const ord = t => t.trim() ? t.trim().split(/\s+/) : [];
  if (o.klik) return ord(d.join("")).map(w => { const n = i++; return `<button class="ord ${U.ord === n ? "valgt" : ""}" data-ord="${n}">${esc(w)}</button>`; }).join(" ");
  return esc(d[0]) + (mk ? `<${mk}>${esc(d[1])}</${mk}>` : esc(d[1])) + esc(d[2]); }
function bog() {
  const kun = U.filter ? r => r.fig === U.filter : U.alle ? () => true : r => r.fund || r.op || r.tjek; const r = (V.protokol || []).filter(kun).slice().reverse(), kanTjek = V.fase === "raad" && V.lys > 1, dom = V.fase === "dom";
  return `<h2>Bevisbog</h2><div class="chips"><button data-g="fspor" class="${!U.alle && !U.filter ? "til" : ""}">Spor</button><button data-g="falle" class="${U.alle && !U.filter ? "til" : ""}">Alle udsagn</button>${U.filter ? `<button class="til" data-g="ffri">${FIG[U.filter].navn} ×</button>` : ""}</div>
  <ul>${r.length ? r.map(r => { const aab = r.fund && !r.op && r.tjek !== "falsk"; return `<li class="${r.op ? "o" : r.tjek === "falsk" ? "x" : aab ? "f" : ""}" style="--c:${FIG[r.fig].farve}"><div class="h"><b>${FIG[r.fig].navn}</b><span>Nat ${r.nat + 1}</span><span>${r.tjek === "falsk" ? "Var forfalsket" : r.op ? "Opklaret" : aab ? "Åbent spor" : ""}${r.tjek === "aegte" ? (aab || r.op ? " · " : "") + "Ægte" : ""}</span></div>${saetning(r.d, { mark: r.fund || r.op ? "mark" : "" })}${r.op ? `<div class="n">${esc(r.op)}</div>` : ""}
    ${V.fase === "raad" && !r.fund && !r.op ? `<button class="mini" data-laes="${r.x}">Peg på et ord</button>` : ""}${kanTjek && !r.tjek && !r.op ? `<button class="mini" data-tjek="${r.x}">Undersøg (koster et lys)</button>` : ""}${dom ? `<button class="mini" data-bev="${r.x}">${(U.bev || []).includes(r.x) ? "✓ Valgt som bevis" : "Brug som bevis"}</button>` : ""}</li>`; }).join("") : `<li style="border-style:dashed">${U.filter ? "Intet fra " + FIG[U.filter].navn + " endnu." : "Her samler I de ord, der røber noget.".replace("I", V.solo ? "du" : "I")}</li>`}</ul>`;
}
function vedTavle() {
  const n = S.NAETTER[V.nat]; return `<h2>Det ved alle</h2><ul>${n.ved.map(t => `<li>${esc(t)}</li>`).join("")}</ul>${V.nye.length ? `<h3>Nyt fra Abbeden</h3><ul>${V.nye.map(o => `<li class="opk">${esc(o.tekst)}</li>`).join("")}</ul>` : ""}<details open><summary>Hjælp til bøjningen</summary><ul><li>${esc(n.hjaelpTekst)}</li>${n.hjaelp.map(t => `<li>${esc(t)}</li>`).join("")}</ul></details>`;
}
const jegKlar = () => V.faerdig.includes(mig);
function venteTekst() { const v = V.spillere.filter(s => !s.off && !V.faerdig.includes(s.id)).map(s => esc(s.navn)); return `<p class="svag">Venter på ${liste(v)}.</p><button class="knap stille" data-g="skub" style="align-self:flex-start" hidden>Fortsæt uden at vente</button>`; }
let sidstFase = 0, faseNr = -1; setInterval(() => { if (V && Date.now() - sidstFase > (V.vaert === mig ? 41000 : 62000)) document.querySelectorAll('[data-g="skub"]').forEach(b => b.hidden = false); }, 2000);

/* pergamentet: det, eleven skal gøre lige nu */
function perg() {
  const n = S.NAETTER[V.nat], solo = V.solo, f = V.fase;
  if (f === "rolle") return `<h2>Du er ${pers(minNr()).navn}</h2><p>${pers(minNr()).hvem} Du sidder ved det runde bord og ser alt med dine egne øjne.</p>${solo ? "" : `<div class="raekke"><button class="knap hold" data-hold>Hold nede for at se din rolle</button><span id="rolle" class="stor" aria-live="polite"></span></div>`}
    <p>Ulven sidder også ved bordet. Den siger ikke, at den er ulven, men <b>måden, den bøjer ordene på,</b> kan røbe, at den ved for meget.</p>
    <p><b>${solo ? "Pas på:" : "Gruppen skal passe på:"}</b> Uskyldige kan også lyde skyldige. Og ${solo || V.forrPc ? "en forræder på borgen" : "forræderen iblandt jer"} bøjer hver nat ét ord om, så et udsagn bliver falsk.</p>
    <p>${solo ? "Find ulven, og bevis det med tre udsagn." : "Find ulven, bevis det med tre udsagn, og afslør forræderen."}</p>${jegKlar() ? venteTekst() : `<div class="raekke"><button class="knap" data-g="klar">Begynd den første nat</button></div>`}`;
  if (f === "hyl") return `<h2>Nat ${V.nat + 1}: ${n.rum}</h2><p class="stor">${esc(n.haendelse)}</p>${V.nye.length ? `<p><b>Abbeden har opklaret noget:</b> ${V.nye.map(o => esc(o.tekst) + ` Derfor sagde ${FIG[o.fig].navn} ”${esc(o.form)}”.`).join(" ")}</p>` : ""}<p>Læs, hvad alle ved. Nyt i nat: <b>${S.TYPER[n.laer].navn.toLowerCase()}</b>.${V.nat ? " Men de gamle slags spor kan også dukke op." : ""}</p>${jegKlar() ? venteTekst() : `<div class="raekke"><button class="knap" data-g="klar">Åbn brevene</button></div>`}`;
  if (f === "segl") {
    if (jegKlar()) return `<h2>Seglet er brudt</h2><p>Brevene bliver båret ind.</p>${venteTekst()}`;
    if (!U.seglOk) { if (U.segl === undefined) { const k = V.kode ? V.spillere.findIndex(s => s.id === mig) + V.nat * 3 + (parseInt(V.kode, 10) % 7) : Math.floor(Math.random() * 8); U.segl = (k + 800) % 8; U.fs = 0; } const o = S.SEGL[V.nat][U.segl];
      return `<h2>Bryd seglet</h2><p>Bøj ordet rigtigt, så brydes seglet.</p><p class="stor"><b>${esc(o.o)}</b> → ${o.k ? esc(o.k) : esc(o.s).replace("___", "<b>____</b>")}</p><form class="raekke" data-form="segl"><input class="felt" id="seglF" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Skriv den rigtige form"><button class="knap">Bryd seglet</button></form>${U.fs ? `<p class="svar nej">${U.fs < 2 ? "Seglet holder. Prøv en anden form af ordet." : `Den rigtige form er <b>${esc(o.a[0])}</b>. Skriv den, så brydes seglet.`}</p>` : ""}`; }
    /* samme opstilling til alle, så forræderen ikke kan kendes på sin skærm */
    const fo = P.rolle === "forraeder", valg = Object.fromEntries((P.valg || []).map(o => [o.fig, o]));
    return `<h2>Hvem har du dårlig fornemmelse om?</h2><p class="svag">Vælg hurtigt og stille. ${fo ? `Du er forræder. Det, du vælger, bliver lavet om. (Ulven: ${FIG[P.ulv].navn})` : solo ? "Du ser til sidst, om din mavefornemmelse holdt." : "De andre får det ikke at vide."}</p><div class="valgliste tre">${S.FIGURER.map(o => { const w = valg[o.id]; return `<button data-segl="${o.id}" ${fo && !w ? "disabled" : ""}><b>${o.navn}</b><br><small>${fo ? w ? `${esc(w.foer[1])} → ${esc(w.efter[1])}` : "kan ikke ændres" : "har noget at skjule"}</small></button>`; }).join("")}</div>`;
  }
  if (f === "vidner") {
    const b = P.runde === V.runde && P.breve || []; if (!b.length) return jegKlar() ? `<h2>Lyt til vidnerne</h2>${venteTekst()}` : `<h2>Brevene bliver åbnet …</h2>`; if (!U.x || !b.some(r => r.x === U.x)) U.x = (b.find(r => !r.doemt) || b[0]).x;
    const r = b.find(r => r.x === U.x), igen = b.filter(r => !r.doemt).length; return kort(r, true, igen, b.length);
  }
  if (f === "raad") {
    if (U.x) { const r = V.protokol.find(r => r.x === U.x); if (r) return kort(r, false); }
    const mi = V.mist[mig], fo = V.forslag, fr = fo && V.protokol.find(r => r.x === fo.x); return `<h2>${solo ? "Tænk over natten" : "Rådet samles"}</h2>${fr ? `<div class="svar info"><p><b>${fo.af === mig ? "Du" : esc((V.spillere.find(s => s.id === fo.af) || {}).navn)} vil bruge et lys på at undersøge:</b> ${FIG[fr.fig].navn}, nat ${fr.nat + 1}: »${saetning(fr.d)}«</p><div class="raekke">${fo.af === mig ? "<span>En anden skal sige ja.</span>" : `<button class="knap" data-ja="${fr.x}">Ja, brug et lys</button>`}<button class="knap stille" data-nej="${fr.x}">Nej</button></div></div>` : ""}<p>${solo ? "Hvem ved for meget? Klik på en figur for at sætte eller fjerne din mistanke." : "Sig det højt: ”Ordet … røber, at …” Klik så på den figur, du mistænker."}</p><p>Tror ${solo ? "du" : "I"}, at et udsagn er forfalsket? <b>Undersøg det i bevisbogen.</b> Det koster et lys${V.lys > 1 ? `, og ${solo ? "du" : "I"} kan undersøge ${V.lys - 1} mere` : ". Der er ikke flere at bruge af"}.</p>${mi ? `<p class="svar info">Du mistænker <b>${FIG[mi].navn}</b>.</p>` : ""}
    ${jegKlar() ? venteTekst() + `<div class="raekke"><button class="knap stille" data-g="fortryd">Vent, jeg er ikke færdig</button></div>` : `<div class="raekke"><button class="knap" data-g="klar" ${mi ? "" : "disabled"}>${V.nat < N - 1 ? "Næste nat" : "Gå til dommen"}</button>${mi ? "" : `<span class="svag">Vælg først, hvem du mistænker.</span>`}</div>`}`;
  }
  if (f === "dom") {
    if (jegKlar()) return `<h2>Dommen er afgivet</h2>${venteTekst()}`; const nb = V.antBev, bev = U.bev || [];
    return `<h2>Dommen</h2>${V.uafgjort && V.stemmer ? `<p class="svar nej">I er ikke enige: ${liste(Object.entries(V.stemmer).map(([f, a]) => `${FIG[f].navn} ${a}`))}. Tal sammen, og stem igen. Er I stadig uenige, trækkes der lod.</p>` : ""}${V.nye.length && !V.uafgjort ? `<p><b>Abbedens sidste brev:</b> ${V.nye.map(o => esc(o.tekst)).join(" ")}</p>` : ""}
    <p><b>1. Klik på ulven.</b> ${U.ulv ? `Du anklager <b>${FIG[U.ulv].navn}</b>.` : ""}</p><p><b>2. Vælg ${nb === 1 ? "dit stærkeste bevis" : `${nb} beviser`} i bevisbogen</b> (${bev.length} af ${nb}). ${solo ? "Vælg spor, der ikke er opklaret." : "Fordel jer, så I ikke vælger det samme."}</p>${V.forrPc ? "" : `<p><b>3. Hvem er forræderen?</b></p><div class="raekke">${V.spillere.filter(s => s.id !== mig).map(s => `<button class="knap ${U.forr === s.id ? "" : "stille"}" data-forr="${s.id}" aria-pressed="${U.forr === s.id}">${esc(s.navn)}</button>`).join("")}</div>`}
    <div class="raekke"><button class="knap" data-g="dom" ${U.ulv && bev.length && (V.forrPc || U.forr) ? "" : "disabled"}>Afgiv dommen</button></div>`;
  }
  return "";
}
function kort(r, egen, igen, alle) {
  const sv = V.svar[mig] && V.svar[mig].x === r.x ? V.svar[mig] : null, aaben = !r.fund && (!egen || !r.doemt), typer = TY.slice(0, Math.max(3, V.nat + 1)), afsl = egen && V.solo;
  const naeste = egen && !aaben ? (igen ? `<button class="knap" data-g="naeste">Næste vidne</button>` : V.solo ? "" : venteTekst()) : "";
  return `<h2>${FIG[r.fig].navn} siger</h2><p class="saet">»${saetning(r.d, { klik: aaben })}«</p>${sv ? `<p class="svar ${sv.ok ? "ok" : "nej"}">${esc(sv.tekst)}</p>` : egen && r.doemt && !r.fund ? `<p class="svar info">Du fandt intet mistænkeligt.</p>` : ""}
  ${aaben ? U.ord === undefined ? `<p>${egen && !V.solo ? "<b>Læs sætningen højt for gruppen.</b> " : ""}Klik på et ord, hvis formen røber noget.</p>${egen ? `<div class="raekke"><button class="knap stille" data-g="intet">Intet ord røber noget</button>${igen ? `<span class="svag">${igen} tilbage</span>` : ""}</div>` : ""}` : `<p><b>Hvad røber ordet?</b></p><div class="valgliste">${typer.map(t => `<button data-type="${t}">${esc(S.TYPER[t].roeber)}</button>`).join("")}</div>` : ""}
  <div class="raekke">${naeste}${!egen ? `<button class="knap stille" data-g="tilRaad">Tilbage til ${V.solo ? "natten" : "rådet"}</button>` : ""}</div>`;
}
let pergK = "", skel = "", nede = false, udskudt = false;
document.addEventListener("pointerdown", () => { nede = true; }, true);
["pointerup", "pointercancel"].forEach(t => window.addEventListener(t, () => { nede = false; if (udskudt) { udskudt = false; setTimeout(tegn, 0); } })); window.addEventListener("blur", () => { nede = false; });
/* skriv kun om, når indholdet er ændret, og giv fokus tilbage til den samme knap */
function saet(el, h) {
  if (!el || el._h === h) return; const a = document.activeElement, inde = a && el.contains(a) && a !== el; let sel = null;
  if (inde) for (const at of a.attributes) if (at.name.startsWith("data-")) { sel = `[${at.name}="${CSS.escape(at.value)}"]`; break; }
  el._h = h; el.innerHTML = h; if (inde) { const n = (sel && el.querySelector(sel + ":not(:disabled)")) || el.querySelector("button:not(:disabled)"); n && n.focus({ preventScroll: true }); }
}
function tegn() {
  if (!V) return; if (nede) { udskudt = true; return; } if (V.runde !== faseNr) { faseNr = V.runde; sidstFase = Date.now() - (V.tid || 0); pergK = ""; }
  if (V.fase === "lobby") { skel = ""; mur(0, 0); lysstyrke(5); lobby(); return rum3({ nat: 0, maane: 0, fase: "lobby", lys: 5, plads: "s" + minNr(), mig, spillere: V.spillere }); }
  if (V.fase === "slut") { if (skel !== "slut" + V.runde) { skel = "slut" + V.runde; slut(); } return; }
  mur(V.nat, V.fase === "dom" ? 5 : V.nat); lysstyrke(V.lys);
  if (skel !== "spil" || !$(".spil")) { skel = "spil"; pergK = ""; app.innerHTML = `<div class="spil"><header class="top"></header><aside class="panel ved"></aside><main class="midt"><div id="bordet" style="display:contents"></div><section class="perg"></section></main><aside class="panel bog"></aside></div>`; }
  const n = S.NAETTER[V.nat];
  saet($(".top"), `<h2>${V.fase === "dom" ? "Fuldmåne" : V.fase === "rolle" ? "Ulveborg" : `Nat ${V.nat + 1} af 5: ${n.rum}`}</h2><div class="trin">${FASER[V.fase] ? Object.entries(FASER).map(([k, t]) => `<span class="${k === V.fase ? "nu" : ""}">${t}</span>`).join("") : ""}</div><div class="fyld"></div>${er3() && V.fase !== "rolle" ? `<button class="knap stille" data-g="bog" aria-pressed="${!!(U.bog === undefined ? ["raad", "dom"].includes(V.fase) : U.bog)}">Bevisbog (${(V.protokol || []).filter(r => r.fund && !r.op && r.tjek !== "falsk").length})</button>` : ""}${V.solo ? "" : `<button class="knap stille hold" data-hold2>Min rolle</button>`}${lydKnap()}<button class="knap stille" data-g="regler">Regler</button><button class="knap stille" data-g="stop">Forlad</button>`);
  saet($(".ved"), V.fase === "rolle" ? `<h2>Fem nætter</h2><ul>${S.NAETTER.map((n, i) => `<li>Nat ${i + 1}: ${n.rum}</li>`).join("")}</ul>` : vedTavle());
  const b = V.fase === "vidner" && P.breve || [], akt = V.fase === "dom" ? U.ulv : U.x ? U.x.split("-")[1] : null;
  saet($("#bordet"), bord({ protokol: V.protokol, mist: V.fase === "raad" ? V.mist : null, solo: V.solo, breve: b.filter(r => !r.doemt).map(r => r.fig), valgt: akt, laast: ["rolle", "hyl", "segl"].includes(V.fase), med: V.spillere, abbed: V.fase === "segl" }) + lysraekke(V.lys));
  const bg = $(".bog"), sc = bg.scrollTop; saet(bg, bog()); bg.scrollTop = sc; skilte3();
  const bogTil = U.bog === undefined ? ["raad", "dom"].includes(V.fase) : U.bog; $(".spil").classList.toggle("udenbog", er3() && !bogTil);
  const h = perg(); /* vælger også, hvilket vidne der taler */
  rum3({ nat: V.nat, maane: V.fase === "dom" ? 5 : V.nat, fase: V.fase, runde: V.runde, lys: V.lys, plads: "s" + minNr(), mig, spillere: V.spillere, mist: V.fase === "raad" ? V.mist || {} : {}, breve: V.fase === "vidner" ? (P.runde === V.runde && P.breve || []).filter(r => !r.doemt).map(r => r.fig) : [], taler: V.fase === "vidner" && U.x ? U.x.split("-")[1] : null, fokus: V.fase === "dom" ? U.ulv : U.x ? U.x.split("-")[1] : V.fase === "raad" ? U.filter || V.mist[mig] : null });
  /* pergamentet tegnes kun om, når indholdet ændrer sig, så det, man er ved at skrive, ikke forsvinder */
  const ny = h + (koe.length ? "\u0001" : ""); if (ny !== pergK) { const p = $(".perg"), v = $("#seglF") && $("#seglF").value; pergK = ny; p._h = null; saet(p, h); if (koe.length) p.querySelectorAll("button").forEach(b => b.disabled = true); const f = $("#seglF"); if (f) { if (v && !U.nulstil) f.value = v; U.nulstil = false; f.focus(); } }
}
function rolleTekst() { return P.rolle === "forraeder" ? `Du er FORRÆDEREN. Ulven er ${FIG[P.ulv].navn}. Beskyt ulven, og bliv ikke opdaget.` : "Du er efterforsker. Find ulven og forræderen."; }

function slut() {
  const R = V.res, p = R.point, solo = V.solo, du = solo ? "du" : "I", vandt = R.ulv === R.valgt, erF = R.forr === mig, max = 100; mur(4, 5); lysstyrke(5);
  const natA = n => R.aendret.find(x => +x.split("-")[0] === n), ops = Object.entries(R.ops).filter(([, o]) => o.alle), maal = Object.entries(R.gaet[mig] || {}).filter(([, f]) => f === R.ulv).length;
  const svag = ops.slice().sort((a, b) => a[1].fundet / a[1].alle - b[1].fundet / b[1].alle || b[1].fejl - a[1].fejl)[0];
  const min = solo ? null : V.spillere.findIndex(s => s.id === mig), nr = solo ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5].filter(n => (n - 1) % V.spillere.length === min);
  app.innerHTML = `<main class="slut"><div class="indre"><h1>${vandt ? "Ulven er fanget!" : "Ulven slap væk"}</h1>${bord({ ulv: R.ulv, laast: true, kun: er3() ? [R.ulv] : null })}
  <section class="perg"><h2>${FIG[R.ulv].navn} var ulven</h2><p>${vandt ? `${solo ? "Du" : "I"} anklagede den rigtige.` : `${solo ? "Du" : "I"} anklagede ${FIG[R.valgt].navn}.`}${R.lod ? " Der blev trukket lod." : ""} ${R.forrNavn ? `<b>${esc(R.forrNavn)}</b> var forræderen${R.forraederRigtig ? ", og det opdagede I." : ", og det opdagede flertallet ikke."}` : R.forraederRigtig ? "Mindst én forfalskning blev afsløret." : "Ingen forfalskning blev afsløret."}${erF ? (vandt ? (R.forraederRigtig ? " Du tabte denne gang." : " Ulven blev taget, men du slap fri.") : " Du reddede ulven. Du har vundet!") : ""}</p>
  <div class="pts"><div class="alt"><b>${p.i_alt}</b> af ${max} point</div><div><b>${p.beviser}</b>/45 beviser</div><div><b>${p.ulv}</b>/15 ulven</div><div><b>${p.forraeder}</b>/15 ${R.forrNavn ? "forræderen" : "forfalskning"}</div><div><b>${p.sprog}</b>/20 sprog</div><div><b>${p.lys}</b>/5 lys</div></div>${maal ? `<p class="svag">Din mavefornemmelse ramte ulven ${maal} af 5 nætter.</p>` : ""}</section>
  <section class="perg"><h2>Sandhed og løgn</h2><p>Sådan blev én form lavet om hver nat.</p><div class="par"><div class="hd">Nat</div><div class="hd">Det sagde vidnet</div><div class="hd">Det blev lavet om til</div>${S.NAETTER.map((n, i) => { const x = natA(i); if (!x) return `<div>${i + 1}</div><div>Ingen ændring</div><div></div>`; const f = x.split("-")[1], o = !!R.slip[x]; return `<div>${i + 1} ${FIG[f].navn}</div><div>${saetning(M.dele(i, f, o), { mark: "u" })}</div><div>${saetning(M.dele(i, f, !o), { mark: "u" })}${R.tjekket[x] ? " <b>(afsløret)</b>" : ""}</div>`; }).join("")}</div>
  <h2>Ulvens egne spor</h2>${Object.keys(R.slip).filter(x => x.endsWith("-" + R.ulv)).sort().map(x => { const [n, f] = x.split("-"), d = M.dele(+n, f, true); return `<p><b>Nat ${+n + 1}:</b> »${saetning(d, { mark: "u" })}« ${esc(S.TYPER[M.type(+n, f)].ok(d[1]))}${R.beviser.includes(x) ? " <b>Brugt som bevis.</b>" : ""}</p>`; }).join("")}</section>
  <section class="perg"><h2>Ulvens tilståelse</h2><p>Skriv, hvad der virkelig skete, som om du er ulven. ${solo ? "Vælg mindst to nætter." : `Du skriver om nat ${liste((nr.length ? nr : [1 + (min % 5)]).map(String))}. Læs jeres dele højt for hinanden til sidst.`}</p><ul>${(solo ? nr : nr.length ? nr : [1 + (min % 5)]).map(n => `<li><b>Nat ${n}:</b> ${esc(S.SANDHED[n - 1])}</li>`).join("")}</ul><p>Brug mindst: ét navneord i <b>bestemt form</b>, ét udsagnsord i <b>førdatid</b> og én sætning i <b>passiv</b>.</p><textarea id="till" aria-label="Skriv tilståelsen" placeholder="Jeg var ikke altid ulv …">${esc(lager.hent("bs-till-" + V.kode + V.runde) || "")}</textarea><div class="raekke"><button class="knap" data-g="hentTekst">Gem teksten som fil</button><button class="knap stille" data-g="kopier">Kopiér teksten</button></div></section>
  <section class="perg"><h2>Det kan ${du} øve</h2><table class="ops"><tr><th>Slags spor</th><th>Fundet</th><th>Forkerte bud</th></tr>${ops.map(([t, o]) => `<tr><td>${S.TYPER[t].navn} <span class="svag">(${S.TYPER[t].kort})</span></td><td>${o.fundet} af ${o.alle}</td><td>${o.fejl}</td></tr>`).join("")}</table>${svag && svag[1].fundet < svag[1].alle ? `<p>Kig mest på <b>${S.TYPER[svag[0]].navn.toLowerCase()}</b>.</p>` : `<p>${solo ? "Du" : "I"} fandt alle sporene.</p>`}
  <div class="raekke">${V.vaert === mig ? `<button class="knap" data-g="start">Spil igen med en ny ulv</button>` : ""}<button class="knap stille" data-g="forlad">Til forsiden</button></div></section></div></main>`;
  rum3({ nat: 4, maane: 5, fase: "slut", runde: V.runde, lys: 5, plads: "s" + minNr(), mig, spillere: V.spillere, ulv: R.ulv }); skilte3();
}

/* ============================================================ ULVEROLLEN (alene) */
let UL = null; const MAXM = 5;
function ulvStart() { UL = { nat: 0, q: 0, mist: 0, fs: 0, trin: "intro", log: [], ved: 0 }; ulvTegn(); setTimeout(() => Lyd.hyl(), 300); }
function ulvTegn() {
  const n = S.ULV[UL.nat], q = n && n.sp[UL.q]; skel = "ulv"; mur(Math.min(UL.nat, 4), UL.trin === "slut" ? 5 : UL.nat); lysstyrke(5);
  if (UL.trin === "slut") return ulvSlut();
  let p = "";
  if (UL.trin === "intro") p = `<h2>${UL.nat ? "" : "Du er ulven. "}Nat ${UL.nat + 1}: ${n.rum}</h2>${UL.nat ? "" : "<p>Du er Smeden. Abbeden forhører dig hver nat. Skriv ordet i en form, der <b>ikke</b> røber, hvad du ved.</p>"}<p class="stor"><b>Kun du ved det:</b> ${esc(n.hemmelig)}</p><p>Læs også, hvad alle andre ved. Det er lige så mistænkeligt at vide for lidt.</p><div class="raekke"><button class="knap" data-u="frem">Mød Abbeden</button></div>`;
  if (UL.trin === "sp") p = `<h2>Abbeden spørger</h2><p class="stor">${esc(q.q)}</p><p class="saet">»${esc(q.s).replace("___", "<b>_____</b>")}«</p><form class="raekke" data-form="ulv"><b>${esc(q.o)}</b><input class="felt" id="ulvF" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Skriv den rigtige form"><button class="knap">Svar</button></form>${UL.fs ? `<p class="svar nej">Den form passer ikke i sætningen. Læs sætningen højt, og prøv igen.</p>` : `<p class="svag">Skriv kun det, der mangler. Du må gerne bruge flere ord, fx en, et eller var.</p>`}`;
  if (UL.trin === "svar") { const l = UL.log[UL.log.length - 1]; p = `<h2>${l.r === "ok" ? "Abbeden nikker" : l.r === "roeb" ? "Abbeden ser på dig" : "Abbeden rynker panden"}</h2><p class="saet">»${esc(q.s).replace("___", `<u>${esc(l.svar)}</u>`)}«</p><p class="svar ${l.r === "ok" ? "ok" : "nej"}">${l.r === "ok" ? "Du røbede ikke noget." : l.r === "roeb" ? esc(q.r) : "Sådan taler Smeden ikke. Du lyder nervøs."}${l.r !== "ok" ? ` Et sikkert svar var <b>${esc(q.ok[0])}</b>.` : ""}</p><div class="raekke"><button class="knap" data-u="frem">${UL.mist >= MAXM ? "Se, hvad der sker" : UL.q < n.sp.length - 1 ? "Næste spørgsmål" : UL.nat < 4 ? "Næste nat" : "Fuldmånen står op"}</button></div>`; }
  app.innerHTML = `<div class="spil"><header class="top"><h2>Ulven: nat ${UL.nat + 1} af 5</h2><div class="fyld"></div>${lydKnap()}<button class="knap stille" data-g="stop">Forlad</button></header><aside class="panel ved"><h2>Det ved alle</h2><ul>${n.ved.map(t => `<li>${esc(t)}</li>`).join("")}</ul><h3>Kun du ved det</h3><ul><li class="opk">${esc(n.hemmelig)}</li></ul></aside><main class="midt">${bord({ valgt: "smeden", laast: true, abbed: true, kun: er3() ? S.FIGURER.map(f => f.id).filter(f => f !== "smeden") : null })}${lysraekke(5)}<section class="perg">${p}</section></main><aside class="panel bog"><h2>Mistanke</h2><div class="mist-m" role="img" aria-label="Mistanke ${UL.mist} af ${MAXM}">${[...Array(MAXM)].map((_, i) => `<i class="${i < UL.mist ? "til" : ""}"></i>`).join("")}</div><p style="color:var(--svag);font-size:16px">Ved ${MAXM} bliver du afsløret.</p><h2>Dine svar</h2><ul>${UL.log.slice().reverse().map(l => `<li class="${l.r === "ok" ? "o" : "f"}">${esc(l.s).replace("___", `<mark>${esc(l.svar)}</mark>`)}</li>`).join("") || "<li style='border-style:dashed'>Ingen endnu.</li>"}</ul></aside></div>`;
  const f = $("#ulvF"); f && f.focus(); const sl = UL.trin === "svar" && UL.log[UL.log.length - 1].r !== "ok";
  rum3({ nat: Math.min(UL.nat, 4), maane: UL.nat, fase: "forhoer", runde: "u" + UL.nat + UL.trin, lys: 5, plads: "smeden", spillere: [], fokus: "abbed", stirrer: sl || UL.mist >= MAXM - 1 }); if (UL.trin === "intro" && er3()) Bord3D.hold("vindue", 3); skilte3();
}
function ulvSlut() {
  const ok = UL.log.filter(l => l.r === "ok").length, fri = UL.mist < MAXM;
  app.innerHTML = `<main class="slut"><div class="indre"><h1>${fri ? "Du slap væk i måneskinnet" : "Du er afsløret"}</h1>${bord({ ulv: "smeden", laast: true, abbed: true, kun: er3() ? [] : null })}<section class="perg"><h2>${ok} af ${UL.log.length} svar holdt</h2><p>${fri ? "Abbeden fik aldrig nok beviser." : `Abbeden fandt fem beviser og standsede dig på nat ${UL.nat + 1}.`}</p>${UL.log.filter(l => l.r !== "ok").length ? `<p><b>Her røbede du dig eller tøvede:</b></p>${UL.log.filter(l => l.r !== "ok").map(l => `<p>»${esc(l.s).replace("___", `<u>${esc(l.svar)}</u>`)}« Sikkert svar: <b>${esc(l.godt)}</b>.</p>`).join("")}` : "<p>Du røbede dig ikke en eneste gang.</p>"}<div class="raekke">${fri ? "" : `<button class="knap" data-u="igen">Prøv nat ${UL.nat + 1} igen</button>`}<button class="knap ${fri ? "" : "stille"}" data-g="ulv">Start forfra</button><button class="knap stille" data-g="forlad">Til forsiden</button></div></section></div></main>`; if (!fri) Lyd.hyl(); rum3({ nat: 4, maane: 5, fase: "forhoer", runde: "uslut", lys: 5, plads: "smeden", spillere: [], fokus: fri ? "vindue" : "abbed", stirrer: !fri }); skilte3();
}
function ulvFrem() {
  if (UL.trin === "intro") UL.trin = "sp"; else { if (UL.mist >= MAXM) UL.trin = "slut"; else if (UL.q < 2) { UL.q++; UL.trin = "sp"; } else if (UL.nat < 4) { UL.nat++; UL.q = 0; UL.trin = "intro"; UL.mistFoer = UL.mist; UL.logFoer = UL.log.length; setTimeout(() => Lyd.hyl(), 300); } else UL.trin = "slut"; } ulvTegn();
}
function ulvSvar(s) {
  if (!s.trim()) return; const q = S.ULV[UL.nat].sp[UL.q], r = M.ulvSvar(q, s); if (r === "form" && !UL.fs) { UL.fs = 1; return ulvTegn(); }
  UL.fs = 0; if (r !== "ok") UL.mist++; UL.log.push({ s: q.s, svar: s.trim().slice(0, 40), r, godt: q.ok[0] }); UL.trin = "svar"; Lyd.skrift(); ulvTegn();
}

/* ============================================================ HÆNDELSER */
const vaelg = (k, v) => { U[k] = v; pergK = ""; tegn(); };
const G_ = {
  lyd() { Lyd.saet(!Lyd.til); lager.gem("bs-lyd", Lyd.til); document.querySelectorAll('[data-g="lyd"]').forEach(b => { b.textContent = "Lyd: " + (Lyd.til ? "til" : "fra"); b.setAttribute("aria-pressed", Lyd.til); }); if (Lyd.til) setTimeout(() => Lyd.hyl(), 500); },
  bog() { U.bog = !(U.bog === undefined ? ["raad", "dom"].includes(V.fase) : U.bog); tegn(); },
  grafik() { if (er3()) Bord3D.sluk(); else { try { localStorage.removeItem("bs-grafik"); sessionStorage.removeItem("bs-langsom"); } catch (e) { } location.reload(); } },
  hjem: () => forside(), gruppe: () => { U = {}; gruppeForm(); }, ulv: () => ulvStart(),
  solo() { mig = "solo"; nyVaert(true, mig, "Du"); U = {}; V = null; P = { pv: 0 }; skel = ""; start(); aendret(); },
  opret() { const n = $("#navn").value.trim(); U.navn = n; if (!n) return gruppeForm("Skriv dit kaldenavn først."); mig = nytId(); nyVaert(false, mig, n.slice(0, 14)); V = null; P = { pv: 0 }; skel = ""; vaertNet(); aendret(); },
  deltag() { const n = $("#navn").value.trim(), k = $("#kode").value.replace(/\D/g, ""); U.navn = n; if (!n) return gruppeForm("Skriv dit kaldenavn først."); if (k.length !== 5) return gruppeForm("Koden er på 5 tal."); skel = ""; deltag(k, n); },
  start() { if (V.fase === "slut" && !V.solo && lag.hidden) { delete lag.dataset.luk; return visLag(`<div class="boks"><h2>Har alle gemt deres tekst?</h2><p>Et nyt spil fjerner tilståelserne fra skærmen hos hele gruppen.</p><div class="raekke"><button class="knap" data-g="start">Ja, spil igen</button><button class="knap stille" data-g="luk">Vent</button></div></div>`); } lukLag(); gor({ t: "start" }); }, klar: () => { Lyd.skrift(); gor({ t: "klar" }); }, fortryd: () => gor({ t: "fortryd" }), skub: () => gor({ t: "skub" }), forlad: () => forlad(),
  stop() { delete lag.dataset.luk; visLag(`<div class="boks"><h2>Vil du forlade spillet?</h2><p>${V && !V.solo && V.vaert === mig ? "Du er vært. Går du, stopper spillet for hele gruppen." : "Du kan ikke fortsætte dér, hvor du slap."}</p><div class="raekke"><button class="knap" data-g="luk">Bliv</button><button class="knap stille" data-g="forlad">Forlad</button></div></div>`); }, luk: () => lukLag(),
  regler() { lag.dataset.luk = 1; visLag(`<div class="boks" style="width:min(700px,100%)"><h2>Sådan finder ${V.solo ? "du" : "I"} ulven</h2><p><b>Seglet:</b> Bøj et ord for at åbne brevene. ${V.solo ? "En forræder" : "Forræderen"} ændrer imens en form i ét udsagn.</p><p><b>Vidnerne:</b> Læs udsagnet${V.solo ? "" : " højt"}. Klik på ordet, hvis formen røber noget. Sammenlign altid med ”Det ved alle”.</p><p><b>Rådet:</b> ${V.solo ? "Sæt din mistanke." : "Forklar jeres beviser for hinanden."} Et udsagn kan undersøges for et lys.</p><p><b>Opklaret</b> betyder, at Abbeden har fundet en god forklaring. Så er sporet ikke længere et bevis.</p><p><b>Dommen:</b> Beviserne giver flest point. Et heldigt gæt er ikke nok.</p><button class="knap" data-g="luk">Luk</button></div>`); },
  intet() { gor({ t: "intet", x: U.x }); if (V.solo && V.fase === "vidner") { U.x = null; U.ord = undefined; pergK = ""; tegn(); } }, naeste() { U.x = null; U.ord = undefined; pergK = ""; tegn(); }, tilRaad() { U.x = null; U.ord = undefined; pergK = ""; tegn(); },
  fspor() { U.alle = false; U.filter = null; tegn(); }, falle() { U.alle = true; U.filter = null; tegn(); }, ffri() { U.filter = null; tegn(); },
  dom() { gor({ t: "dom", ulv: U.ulv, bev: U.bev || [], forr: U.forr || null }); },
  kopier() { const t = $("#till").value; navigator.clipboard.writeText(t).then(() => toast("Teksten er kopieret."), () => { $("#till").select(); toast("Tryk Ctrl+C for at kopiere."); }); },
  hentTekst() { const t = $("#till").value; if (!t.trim()) return toast("Skriv tilståelsen først."); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeffUlvens tilståelse\r\n\r\n" + t.replace(/\r?\n/g, "\r\n")], { type: "text/plain;charset=utf-8" })); a.download = "Ulvens tilstaaelse.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
};
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
  if (d.g && G_[d.g]) return G_[d.g](); if (d.u === "frem") return ulvFrem(); if (d.u === "igen") { UL.log = UL.log.slice(0, UL.logFoer || 0); UL.mist = Math.min(UL.mistFoer || 0, MAXM - 2); UL.q = 0; UL.fs = 0; UL.trin = "intro"; return ulvTegn(); }
  if (!V) return;
  if (d.fig) { if (V.fase === "vidner") { const r = (P.breve || []).find(r => r.fig === d.fig); if (r) { U.x = r.x; U.ord = undefined; pergK = ""; tegn(); } else toast(V.solo ? "" : `En anden har brevet fra ${FIG[d.fig].navn}. Lyt efter.`); } else if (V.fase === "raad") { U.filter = d.fig; gor({ t: "mist", fig: d.fig }); tegn(); } else if (V.fase === "dom") { U.filter = d.fig; vaelg("ulv", d.fig); } return; }
  if (d.ord !== undefined) return vaelg("ord", U.ord === +d.ord ? undefined : +d.ord);
  if (d.type) { const i = U.ord; U.ord = undefined; Lyd.skrift(); return gor({ t: "mark", x: U.x, i, type: d.type }); }
  if (d.segl) return gor({ t: "segl", fig: d.segl }); if (d.laes) { U.x = d.laes; U.ord = undefined; pergK = ""; return tegn(); }
  if (d.tjek) return gor({ t: "tjek", x: d.tjek }); if (d.ja) return gor({ t: "tjekJa", x: d.ja }); if (d.nej) return gor({ t: "tjekNej", x: d.nej });
  if (d.bev) { const a = U.bev || [], h = a.includes(d.bev); if (!h && a.length >= V.antBev) return toast(V.antBev === 1 ? "Du kan kun vælge ét bevis. Fjern det andet først." : `Du kan kun vælge ${V.antBev} beviser.`); return vaelg("bev", h ? a.filter(x => x !== d.bev) : a.concat(d.bev)); }
  if (d.forr) return vaelg("forr", d.forr);
});
document.addEventListener("input", e => { if (e.target.id === "till" && V) lager.gem("bs-till-" + V.kode + V.runde, e.target.value); });
document.addEventListener("submit", e => { e.preventDefault(); const f = e.target.dataset.form;
  if (f === "segl") { const s = $("#seglF").value; if (!s.trim()) return; if (M.seglOk(S.SEGL[V.nat][U.segl], s)) { U.seglOk = true; Lyd.segl(); } else { U.fs++; U.nulstil = U.fs >= 2; } pergK = ""; tegn(); } if (f === "ulv") ulvSvar($("#ulvF").value); });
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "kode") G_.deltag(); if (e.key === "Escape" && !lag.hidden) lukLag(); });
/* hold nede for at se rollen – også med mellemrumstasten */
const vis = b => { if (b.hasAttribute("data-hold")) $("#rolle").textContent = rolleTekst(); else if (b.hasAttribute("data-hold2")) b.textContent = P.rolle === "forraeder" ? "Forræder · ulven: " + FIG[P.ulv].navn : "Efterforsker"; };
const skjul = () => { const r = $("#rolle"); if (r) r.textContent = ""; const b = $("[data-hold2]"); if (b) b.textContent = "Min rolle"; };
document.addEventListener("pointerdown", e => { const b = e.target.closest(".hold"); if (b) vis(b); }); ["pointerup", "pointercancel", "blur"].forEach(t => window.addEventListener(t, skjul));
document.addEventListener("keydown", e => { if (e.key === " " && e.target.classList && e.target.classList.contains("hold")) { e.preventDefault(); vis(e.target); } }); document.addEventListener("keyup", skjul);
if (lager.hent("bs-lyd")) document.addEventListener("pointerdown", () => { if (lager.hent("bs-lyd")) Lyd.saet(true); }, { once: true });

/* 3D er klar (eller slået fra): tegn det hele om */
window.addEventListener("bord3d", () => { document.querySelectorAll("#bordet,.top,.bog,.ved").forEach(e => e._h = null); if (UL) return ulvTegn(); if (!V) { if ($(".valg3")) forside(); else if (sidstRum) rum3(sidstRum); return; } if (V.fase === "slut") skel = ""; tegn(); });
/* genoptag efter genindlæsning */
const gv = lager.hent("bs-vaert"), ge = lager.hent("bs-elev");
if (gv && gv.spillere) { H = gv; mig = H.vaert; H.P = {}; H.spillere.forEach(s => s.set = Date.now()); if (!H.solo) vaertNet(H.krypto); ud(); } else if (ge) deltag(ge.kode, ge.navn, ge); else forside();
})();
