/* Tekstværkstedet v2 – byen Havnstrup: kort, kollision, stifinding og tegning på canvas.
   Ren logik + tegning; ingen spilregler (de ligger i spil_skabelon.html). Indsættes af build.py.
   Kan også require'es i node (test af kortet: alle steder kan nås, porte spærrer).
   Alt tegnes i kode – ingen eksterne billeder. */
(function (root) {
"use strict";
const CW = 24, CH = 18, W = 72, H = 36;   /* kvarter = 24×18 felter (inkl. kant), by = 3×2 kvarterer */
/* Kortets tegn (inderst 22×16 pr. kvarter):
   . jord  , jord 2 (bane/plads/gravsted)  = vej  B hus  T træ  ~ vand  o pynt (fast)
   a–h, i, j steder/lokkesteder (opslagstavle, seddel …)  N ankomst-person  D Din tur-person  S stor tekst  P øvehjørne  L lås (kun K5)  @ start  g mål (K1) */
const KORT = {
  K1: [
    "TT.....o.......T..T.TT",
    "T.BBBBB......jo......T",
    "..BBBBB...,,,,,,,,,,..",
    "..BBBBB.bg,,,,,,,,,,g.",
    "...S..a...,,,,,,,,,,c.",
    "N.........,,,,,,,,,,..",
    "..@...................",
    "======================",
    "======================",
    ".....d.........e....o.",
    ".BBB.....BBBB.......i.",
    ".BBB..P..BBBBf...T..T.",
    ".BBB.....BBBB.........",
    "...h.......D....T....T",
    "T..~~~~..........o..TT",
    "TT.~~~~..T.....T.TTTTT"],
  K2: [
    "BBBBBB..o..BBBBB..BBBB",
    "BBBBBB.....BBBBB..BBBB",
    "BBBBBB..a..BBBBB..BBBB",
    "..S.......,,,,b,......",
    "o.....,,,,,,,,,,,,c..o",
    "N....j,,,,,o,,,,,,....",
    "......,,,,,,,,,,,,....",
    "======================",
    "======================",
    "......d.........e.....",
    ".BBBB...BBBBBB...BBBB.",
    ".BBBB.P.BBBBBB...BBBB.",
    ".BBBB...BBBBBB.f.BBBB.",
    "....h....D............",
    "..o....o.....o....o.i.",
    "T..o..T....T..o...T..T"],
  K3: [
    "TTTBBBBBB..T..BBBBB.TT",
    "T..BBBBBB.....BBBBB..T",
    "...BBBBBB..a..BBBBB...",
    "....S..........h..i.o.",
    "N.....,,,,,,,,......T.",
    "......,o,o,o,,..b.....",
    "T.....,,,,,,,,......T.",
    "==========j.....c.....",
    "==========.....o......",
    ".....d....==.........T",
    ".BBBB.....==..BBBBB...",
    ".BBBB..P..==..BBBBB...",
    ".BBBB.....==..BBBBB...",
    "......e...==.......f..",
    "T..o......==.....D...T",
    "TT...T....==....T...TT"],
  K4: [
    ".BBBB.....==.....BBBB.",
    ".BBBB..a..==.....BBBB.",
    ".BBBB.....==..b..BBBB.",
    "..S.......==.....N....",
    "......,,,,,,,,,,......",
    "..o...,,,~~~~,,,...o..",
    ".....j,,,~~~~c,,......",
    "==========,,,,,,....i.",
    "==========,,,,,,......",
    "..d.......,,,,,,.....o",
    ".BBBB..........BBBBB..",
    ".BBBB..P..e....BBBBB..",
    ".BBBB..........BBBBB..",
    "...h......o.....f.....",
    "..o.....D.........o...",
    "T.....T....T.....T...T"],
  K5: [
    "BBBBBBB....BBBBBB..o..",
    "BBBBBBB....BBBBBB.....",
    "BBBBBBB..a.BBBBBB..b..",
    "...S..........j......N",
    "o.......,,,,,,,......o",
    "........,,,L,,,.......",
    "..c.....,,,,,,,.......",
    "======================",
    "======================",
    "..d...o.......o...e...",
    ".BBBBB...BBBBB...BBBB.",
    ".BBBBB.P.BBBBB...BBBB.",
    ".BBBBB...BBBBB.f.BBBB.",
    "...h.........D........",
    "o.....o.....o......io.",
    "TT..T.....T......T..TT"]
};
/* placering i byen (kolonne, række) og porte mellem kvartererne (låsen i kvarter vi åbner porten) */
const CELLE = {K1: [0, 0], K2: [1, 0], K3: [2, 0], K4: [2, 1], K5: [1, 1]};
const ORDEN = ["K1", "K2", "K3", "K4", "K5"];
const PORTE = [
  {vi: 0, felter: [[23, 8], [23, 9], [24, 8], [24, 9]]},
  {vi: 1, felter: [[47, 8], [47, 9], [48, 8], [48, 9]]},
  {vi: 2, felter: [[59, 17], [60, 17], [59, 18], [60, 18]]},
  {vi: 3, felter: [[47, 26], [47, 27], [48, 26], [48, 27]]}
];
/* Steder: hvilken plads (a–h) på kortet passer til stedets navn i verden.json ("Målet" står ved målet osv.).
   Ukendte navne får første ledige plads; verden.json kan også give "plads":"b". _lokke = navn på den ledige plads (ingen opgave). */
const PLADSER = {
  K1: {Materialerummet: "a", Pedelkontoret: "d", Kiosken: "f", "Omklædningsrummet": "h", "Udskiftningsbænken": "c", "Målet": "b", _lokke: {e: "Cykelstativet", i: "Flagstangen", j: "Parkeringspladsen"}},
  K2: {Telefonbordet: "a", Vagtstuen: "h", Sportsredaktionen: "c", Arkivet: "f", Kantinen: "e", "Redaktørens kontor": "b", _lokke: {d: "Busskuret", i: "Cykelparkeringen", j: "Blomsterbedet"}},
  K3: {Postkassen: "d", Skrivebordet: "a", Bogreolen: "h", Trappen: "b", Pejsestuen: "f", "Kælderen": "e", _lokke: {c: "Lygtepælen", i: "Brønden", j: "Havelågen"}},
  K4: {Busstoppestedet: "a", Mobilmasten: "b", Skateparken: "d", Springvandet: "c", "Caféen": "e", "Storskærmen": "f", _lokke: {h: "Cykelstativet", i: "Apoteket", j: "Blomsterbutikken"}},
  K5: {Garderoben: "h", Studiebordet: "c", "Chatskærmen": "b", Lydpulten: "d", "Døren": "a", Kaffebordet: "f", _lokke: {e: "Kabeltromlen", i: "Fotolampen", j: "Plantekrukken"}}
};
/* steder → pladser for ét kvarter: {stedId: slot}, plus lokkepladser [{slot, navn}] */
function placer(wd, kv, vi) {
  const fri = wd.slots.filter(s => s.vi === vi && /[a-fhij]/.test(s.ch)), P = PLADSER[ORDEN[vi]] || {}, brugt = new Set(), res = {};
  for (const st of kv.steder || []) { const ch = st.plads || P[st.navn]; const s = ch && fri.find(x => x.ch === ch && !brugt.has(x)); if (s) { brugt.add(s); res[st.id] = s; } }
  for (const st of kv.steder || []) { if (res[st.id]) continue; const s = fri.find(x => !brugt.has(x)); if (s) { brugt.add(s); res[st.id] = s; } }
  const lokke = fri.filter(s => !brugt.has(s)).map(s => ({slot: s, navn: (P._lokke || {})[s.ch] || "Et stille hjørne"}));
  return {res, lokke};
}
/* Kvarterernes udseende: jord, jord 2, vej, kant, huse og pynt */
const TEMA = {
  K1: {navn: "Sportsklubben", jord: ["#7cc576", "#74bd6e"], jord2: ["#4fae58", "#47a352"], vej: ["#e8d6a8", "#dfcb98"], kant: "hæk", hus: [["#fff4dc", "#d9483b"], ["#fff4dc", "#2f6fd0"], ["#f6e7c8", "#3a8f4f"]], pynt: "kegle", nat: 0},
  K2: {navn: "Avisen", jord: ["#d9d4c7", "#d1ccbe"], jord2: ["#c4b8a2", "#bcb099"], vej: ["#5b6170", "#565c6a"], kant: "hegn", hus: [["#c9634a", "#5b3a2e"], ["#7fa7d9", "#2c4a78"], ["#e8dcc0", "#3a5a8c"]], pynt: "lygte", nat: 0},
  K3: {navn: "Gyserforlaget", jord: ["#4a3f5c", "#463b57"], jord2: ["#2f4a3a", "#2b4535"], vej: ["#6b6276", "#655c70"], kant: "mur", hus: [["#3b2d4f", "#1d1527"], ["#4a3b5e", "#241a33"], ["#2e2a3a", "#16121f"]], pynt: "gravsten", nat: .28},
  K4: {navn: "Feedet", jord: ["#ffd9e8", "#ffd1e3"], jord2: ["#bdf0ff", "#b0e9fb"], vej: ["#ffffff", "#f6f1fa"], kant: "neon", hus: [["#ffffff", "#ff5fa2"], ["#f1eaff", "#7b5cff"], ["#eafff7", "#19c2a0"]], pynt: "hjerte", nat: 0},
  K5: {navn: "Studiet", jord: ["#2b2d3a", "#282a36"], jord2: ["#b3262e", "#a82229"], vej: ["#3a3d4d", "#353848"], kant: "hegn", hus: [["#1e1f2b", "#e23b3b"], ["#24263a", "#ffd84d"], ["#1b1c27", "#5fb8ff"]], pynt: "projektor", nat: .12}
};
const BLOK = new Set(["B", "T", "~", "o", "g", "#", "S", "P", "L", "N", "D", "a", "b", "c", "d", "e", "f", "h", "i", "j", "H"]);

function lav() {
  const tile = new Array(W * H).fill("H"), dist = new Int8Array(W * H).fill(-1);
  const slots = [], huse = [];
  let spawn = null;
  for (const id of ORDEN) {
    const [cx, cy] = CELLE[id], ox = cx * CW, oy = cy * CH, vi = ORDEN.indexOf(id), rows = KORT[id];
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const gx = ox + x, gy = oy + y, i = gy * W + gx;
      dist[i] = vi;
      if (x === 0 || y === 0 || x === CW - 1 || y === CH - 1) { tile[i] = "#"; continue; }
      let c = rows[y - 1][x - 1];
      if (c === "@") { spawn = {x: gx + .5, y: gy + .5}; c = "."; }
      if (/[a-fhijNDSPL]/.test(c)) slots.push({k: id, vi, ch: c, x: gx, y: gy});
      tile[i] = c;
    }
  }
  for (const p of PORTE) for (const [x, y] of p.felter) tile[y * W + x] = "G";
  /* huse: sammenhængende B-rektangler i hvert kvarter */
  const seen = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (tile[i] !== "B" || seen[i]) continue;
    let w = 0; while (x + w < W && tile[y * W + x + w] === "B" && dist[y * W + x + w] === dist[i]) w++;
    let h = 0; while (y + h < H && [...Array(w)].every((_, k) => tile[(y + h) * W + x + k] === "B" && dist[(y + h) * W + x + k] === dist[i])) h++;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) seen[yy * W + xx] = 1;
    huse.push({x, y, w, h, vi: dist[i], n: huse.length});
  }
  return {W, H, tile, dist, slots, huse, spawn, porte: PORTE};
}
const at = (wd, x, y) => x < 0 || y < 0 || x >= W || y >= H ? "H" : wd.tile[y * W + x];
/* fast felt? aabent[vi] = porten fra kvarter vi er åben */
function fast(wd, x, y, aabent) {
  const c = at(wd, x, y);
  if (c === "G") { const p = PORTE.find(p => p.felter.some(f => f[0] === x && f[1] === y)); return !(aabent && aabent[p.vi]); }
  return BLOK.has(c);
}
/* bredde-først-søgning fra felt til felt (kun gennem frie felter) */
function sti(wd, aabent, fra, til) {
  const s = fra[1] * W + fra[0], m = til[1] * W + til[0];
  if (s === m) return [];
  const prev = new Int32Array(W * H).fill(-1); prev[s] = s;
  const q = [s];
  for (let h = 0; h < q.length; h++) {
    const c = q[h]; if (c === m) break;
    const cx = c % W, cy = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, n = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || prev[n] >= 0 || fast(wd, nx, ny, aabent)) continue;
      prev[n] = c; q.push(n);
    }
  }
  if (prev[m] < 0) return null;
  const out = []; for (let c = m; c !== s; c = prev[c]) out.push([c % W, (c / W) | 0]);
  return out.reverse();
}
/* nærmeste frie nabofelt til et fast felt (det sted, spilleren skal stå for at undersøge) */
function nabo(wd, aabent, x, y, fra) {
  let best = null, bd = 1e9;
  for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const nx = x + dx, ny = y + dy; if (fast(wd, nx, ny, aabent)) continue;
    if (dx && dy && fast(wd, x + dx, y, aabent) && fast(wd, x, y + dy, aabent)) continue;
    const p = fra ? sti(wd, aabent, fra, [nx, ny]) : [];
    if (!p) continue;
    const d = p.length + (dx && dy ? .5 : 0); if (d < bd) { bd = d; best = [nx, ny]; }
  }
  return best;
}
/* bevægelse med kollision (akse for akse), r = spillerens radius i felter */
function flyt(wd, aabent, p, dx, dy, r) {
  r = r || .3;
  const hit = (x, y) => fast(wd, Math.floor(x - r), Math.floor(y - r), aabent) || fast(wd, Math.floor(x + r), Math.floor(y - r), aabent) || fast(wd, Math.floor(x - r), Math.floor(y + r), aabent) || fast(wd, Math.floor(x + r), Math.floor(y + r), aabent);
  if (dx && !hit(p.x + dx, p.y)) p.x += dx;
  if (dy && !hit(p.x, p.y + dy)) p.y += dy;
  return p;
}
const kvarterVed = (wd, x, y) => wd.dist[Math.floor(y) * W + Math.floor(x)];

/* ---------------- v3 §4: liv i byen (personer, quest-ting, smedjen) ----------------
   Alt her er ren geometri: hvilke felter er ledige, ruter for personer, der går rundt, og bevægelse.
   Personer og quest-ting er IKKE fast i kollisionen – de kan aldrig spærre vejen. */
const GAA = new Set([".", ",", "="]);
/* felter i kvarter vi, man kan gå på og nå fra ankomst-personen (med alle porte lukket), og som ikke støder op til et sted */
function ledige(wd, vi, medVej) {
  const N = wd.slots.find(s => s.vi === vi && s.ch === "N"); if (!N) return [];
  const start = nabo(wd, [], N.x, N.y, null); if (!start) return [];
  const seen = new Uint8Array(W * H), q = [start[1] * W + start[0]]; seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % W, cy = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy, n = ny * W + nx; if (seen[n] || fast(wd, nx, ny, []) || wd.dist[n] !== vi) continue; seen[n] = 1; q.push(n); } }
  const naerSlot = (x, y) => wd.slots.some(s => Math.abs(s.x - x) <= 1 && Math.abs(s.y - y) <= 1);
  return q.map(c => [c % W, (c / W) | 0]).filter(([x, y]) => GAA.has(at(wd, x, y)) && (medVej || at(wd, x, y) !== "=") && !naerSlot(x, y));
}
/* vælg n felter (deterministisk ud fra seed), mindst minAfst fra hinanden og fra felterne i undgaa */
function vaelgFelter(wd, vi, n, seed, undgaa, minAfst, medVej) {
  const L = ledige(wd, vi, medVej).map(f => ({f, h: hash(f[0] * 31 + seed * 7, f[1] * 17 + seed * 13)})).sort((a, b) => a.h - b.h);
  const ud = [], md = minAfst == null ? 3 : minAfst, alle = (undgaa || []).slice();
  for (const {f} of L) { if (ud.length >= n) break; if (alle.some(g => Math.abs(g[0] - f[0]) + Math.abs(g[1] - f[1]) < md)) continue; ud.push(f); alle.push(f); }
  return ud;
}
/* rute for en person: k stoppesteder i kvarteret, forbundet med korteste vej (porte lukket, så personen bliver i sit kvarter).
   Returnerer {celler:[[x,y]…] (en løkke), stop:Set(indeks i celler)} */
function rute(wd, vi, seed, k, undgaa) {
  const wp = vaelgFelter(wd, vi, k || 3, seed, undgaa, 5, true);
  if (wp.length < 2) return {celler: wp.length ? [wp[0]] : [], stop: new Set([0])};
  const celler = [wp[0]], stop = new Set([0]);
  for (let i = 0; i < wp.length; i++) {
    const p = sti(wd, [], wp[i], wp[(i + 1) % wp.length]) || [];
    for (const c of p) celler.push(c);
    if (i < wp.length - 1) stop.add(celler.length - 1);
  }
  celler.pop();   /* løkken slutter, hvor den begyndte */
  return {celler, stop};
}
/* flyt en person langs sin rute. pe = {rute, i, x, y (midten af figuren i felter), pause, staa (står stille, fx når spilleren er tæt på)} */
function gaaRute(pe, dt, fart) {
  const R = pe.rute; pe.gaar = false;
  if (!R || R.celler.length < 2 || pe.staa) return pe;
  if (pe.pause > 0) { pe.pause -= dt; return pe; }
  const [nx, ny] = R.celler[pe.i], tx = nx + .5, ty = ny + .5, dx = tx - pe.x, dy = ty - pe.y, d = Math.hypot(dx, dy), s = (fart || 1.6) * dt;
  if (d <= s) { pe.x = tx; pe.y = ty; if (R.stop.has(pe.i)) pe.pause = 1.2 + hash(pe.i, nx) * 1.6; pe.i = (pe.i + 1) % R.celler.length; }
  else { pe.x += dx / d * s; pe.y += dy / d * s; pe.gaar = true; pe.vend = dx < 0 ? -1 : dx > 0 ? 1 : pe.vend; }
  return pe;
}
/* taleboble over en person (kort replik). Ombrydes til højst ca. 5 felters bredde */
function boble(c, txt, px, py, T) {
  c.font = "700 " + Math.max(12, T * .3 | 0) + "px Nunito,sans-serif";
  const maxW = T * 5.2, ord = String(txt).split(" "), lin = []; let cur = "";
  for (const o of ord) { const t = cur ? cur + " " + o : o; if (c.measureText(t).width > maxW && cur) { lin.push(cur); cur = o; } else cur = t; }
  if (cur) lin.push(cur);
  const lh = Math.max(15, T * .38), w = Math.min(maxW, Math.max(...lin.map(l => c.measureText(l).width))) + 16, h = lin.length * lh + 10, x = px - w / 2, y = py - T * 1.25 - h;
  c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 2; rr(c, x, y, w, h, 9); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(px - 6, y + h - 1); c.lineTo(px, y + h + 9); c.lineTo(px + 6, y + h - 1); c.closePath(); c.fill(); c.beginPath(); c.moveTo(px - 6, y + h); c.lineTo(px, y + h + 9); c.lineTo(px + 6, y + h); c.stroke();
  c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "middle"; lin.forEach((l, k) => c.fillText(l, px, y + 5 + lh * (k + .5))); c.textAlign = "start"; c.textBaseline = "alphabetic";
}

/* ---------------- tegning ---------------- */
const INK = "#14202b";
function hash(x, y) { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function box(c, x, y, w, h, fill, r) { rr(c, x, y, w, h, r || 3); c.fillStyle = fill; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); }

function tegnJord(c, wd, x, y, T, t) {
  const ch = at(wd, x, y), vi = wd.dist[y * W + x], px = x * T, py = y * T;
  if (vi < 0) {   /* havnen: hav med bølger */
    c.fillStyle = (x + y) % 2 ? "#3a8fd0" : "#3787c6"; c.fillRect(px, py, T + 1, T + 1);
    const ph = Math.sin(t * 1.5 + x * .9 + y * .4) * 3;
    c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 4, py + T * .5 + ph); c.quadraticCurveTo(px + T * .5, py + T * .3 + ph, px + T - 4, py + T * .5 + ph); c.stroke();
    return;
  }
  const th = TEMA[ORDEN[vi]], k = (x + y) % 2;
  let col = th.jord[k];
  if (ch === "," || (ch === "g" && vi === 0)) col = th.jord2[(x >> 0) % 2];
  if (ch === "=") col = th.vej[k];
  if (ch === "~") col = (x + y) % 2 ? "#5fb8ff" : "#55aef5";
  c.fillStyle = col; c.fillRect(px, py, T + 1, T + 1);
  const hv = hash(x, y);
  if (ch === "." && ORDEN[vi] === "K1" && hv < .25) { c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(px + hv * T * 3 % T, py + T * .3, 3, 6); }
  if (ch === "." && ORDEN[vi] === "K2") { c.strokeStyle = "rgba(0,0,0,.08)"; c.lineWidth = 1; c.strokeRect(px + .5, py + .5, T, T); }
  if (ch === "." && ORDEN[vi] === "K3" && hv < .3) { c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.arc(px + T * hv * 3 % T, py + T * .6, 3, 0, 7); c.fill(); }
  if (ch === "." && ORDEN[vi] === "K4" && hv < .12) { c.fillStyle = "#ff8fc0"; c.font = "bold " + (T * .35 | 0) + "px sans-serif"; c.fillText("♥", px + T * .3, py + T * .6); }
  if (ch === "." && ORDEN[vi] === "K5" && hv < .1) { c.fillStyle = "rgba(255,216,77,.25)"; c.fillRect(px, py + T * .45, T, 3); }
  if (ch === "," && ORDEN[vi] === "K4") { c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 1; c.strokeRect(px + 2.5, py + 2.5, T - 4, T - 4); }
  if (ch === "~") { const ph = Math.sin(t * 2 + x + y) * 2; c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 5, py + T * .5 + ph); c.lineTo(px + T - 5, py + T * .5 - ph); c.stroke(); }
  if (ch === "=") {
    if (ORDEN[vi] === "K2" && y % 2 === 0) { c.fillStyle = "#f2e6a0"; c.fillRect(px + T * .2, py + T - 2, T * .5, 3); }
    if (ORDEN[vi] === "K5" && y % 2 === 0) { for (let s = 0; s < 4; s++) { c.fillStyle = s % 2 ? INK : "#ffd84d"; c.fillRect(px + s * T / 4, py + T - 3, T / 4, 4); } }
    if (ORDEN[vi] === "K1" && hv < .3) { c.fillStyle = "rgba(0,0,0,.08)"; c.beginPath(); c.arc(px + T * .3 + hv * 20, py + T * .4, 2, 0, 7); c.fill(); }
  }
}
/* fodboldbanens hvide streger (K1) */
function tegnBane(c, T) {
  const x0 = 11 * T, y0 = 3 * T, w = 10 * T, h = 4 * T;
  c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 3;
  c.strokeRect(x0 + 3, y0 + 3, w - 6, h - 6);
  c.beginPath(); c.moveTo(x0 + w / 2, y0 + 3); c.lineTo(x0 + w / 2, y0 + h - 3); c.stroke();
  c.beginPath(); c.arc(x0 + w / 2, y0 + h / 2, T * .9, 0, 7); c.stroke();
  c.strokeRect(x0 + 3, y0 + h / 2 - T, T * 1.2, T * 2); c.strokeRect(x0 + w - 3 - T * 1.2, y0 + h / 2 - T, T * 1.2, T * 2);
}
function tegnKant(c, wd, x, y, T, t) {
  const vi = wd.dist[y * W + x], th = TEMA[ORDEN[vi]] || TEMA.K1, px = x * T, py = y * T;
  if (th.kant === "hæk") { c.fillStyle = "#2f7d3a"; c.fillRect(px, py, T + 1, T + 1); c.fillStyle = "#3d9a4a"; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(px + T * (.2 + .3 * k), py + T * (.35 + .2 * ((x + k) % 2)), T * .22, 0, 7); c.fill(); } }
  else if (th.kant === "mur") { c.fillStyle = "#5d5468"; c.fillRect(px, py, T + 1, T + 1); c.strokeStyle = "#2c2535"; c.lineWidth = 1.5; for (let r = 0; r < 3; r++) { c.beginPath(); c.moveTo(px, py + r * T / 3); c.lineTo(px + T, py + r * T / 3); c.stroke(); c.beginPath(); c.moveTo(px + (r % 2 ? T / 2 : 0) + .5, py + r * T / 3); c.lineTo(px + (r % 2 ? T / 2 : 0) + .5, py + (r + 1) * T / 3); c.stroke(); } }
  else if (th.kant === "neon") { c.fillStyle = "#f3e9ff"; c.fillRect(px, py, T + 1, T + 1); c.fillStyle = (x + y) % 2 ? "#ff5fa2" : "#5fd3ff"; c.fillRect(px + T * .1, py + T * .4, T * .8, T * .2); }
  else { c.fillStyle = ORDEN[vi] === "K5" ? "#1b1c27" : "#a9a393"; c.fillRect(px, py, T + 1, T + 1); c.fillStyle = ORDEN[vi] === "K5" ? "#5c6070" : "#3a3f4b"; for (let k = 0; k < 4; k++) c.fillRect(px + 3 + k * T / 4, py + 4, 3, T - 8); c.fillRect(px, py + 6, T, 3); }
}
function tegnTrae(c, x, y, T, vi, t) {
  const px = x * T + T / 2, py = y * T + T / 2, sw = Math.sin(t * 1.2 + x) * 1.5;
  c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(px, py + T * .38, T * .4, T * .14, 0, 0, 7); c.fill();
  if (ORDEN[vi] === "K3") {   /* dødt træ */
    c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(px, py + T * .4); c.lineTo(px, py - T * .4); c.moveTo(px, py - T * .1); c.lineTo(px - T * .35 + sw, py - T * .5); c.moveTo(px, py - T * .25); c.lineTo(px + T * .32 + sw, py - T * .62); c.stroke();
    c.strokeStyle = "#5a4636"; c.lineWidth = 3; c.stroke(); c.lineCap = "butt"; return;
  }
  if (ORDEN[vi] === "K4") {   /* palme */
    c.fillStyle = "#c98f55"; c.fillRect(px - 3, py - T * .3, 6, T * .7); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(px - 3, py - T * .3, 6, T * .7);
    c.fillStyle = "#19c2a0"; for (let k = 0; k < 5; k++) { const a = k * 1.25 + sw * .05; c.beginPath(); c.ellipse(px + Math.cos(a) * T * .25, py - T * .35 + Math.sin(a) * T * .12, T * .28, T * .1, a, 0, 7); c.fill(); c.stroke(); } return;
  }
  c.fillStyle = "#6b4226"; c.fillRect(px - 3, py, 6, T * .42);
  const g = ORDEN[vi] === "K5" ? ["#2b6a54", "#347a62"] : ["#2f8a3e", "#3fa34f"];
  c.fillStyle = g[0]; c.beginPath(); c.arc(px + sw, py - T * .12, T * .42, 0, 7); c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
  c.fillStyle = g[1]; c.beginPath(); c.arc(px - T * .12 + sw, py - T * .24, T * .2, 0, 7); c.fill();
}
function tegnPynt(c, x, y, T, vi, t) {
  const px = x * T + T / 2, py = y * T + T / 2, k = TEMA[ORDEN[vi]].pynt;
  c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(px, py + T * .36, T * .3, T * .1, 0, 0, 7); c.fill();
  c.lineWidth = 2; c.strokeStyle = INK;
  if (k === "kegle") { c.fillStyle = "#ff8a2a"; c.beginPath(); c.moveTo(px, py - T * .38); c.lineTo(px + T * .26, py + T * .32); c.lineTo(px - T * .26, py + T * .32); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#fff"; c.fillRect(px - T * .13, py - T * .02, T * .26, T * .1); }
  else if (k === "lygte") { c.fillStyle = "#3a3f4b"; c.fillRect(px - 2, py - T * .55, 4, T * .9); c.fillStyle = "#ffe27a"; c.beginPath(); c.arc(px, py - T * .58, T * .14, 0, 7); c.fill(); c.stroke(); }
  else if (k === "gravsten") { box(c, px - T * .22, py - T * .3, T * .44, T * .62, "#8a8597", T * .2); c.strokeStyle = "#5d5468"; c.beginPath(); c.moveTo(px - T * .1, py - T * .05); c.lineTo(px + T * .1, py - T * .05); c.moveTo(px, py - T * .18); c.lineTo(px, py + T * .1); c.stroke(); }
  else if (k === "hjerte") { c.fillStyle = "#ff5fa2"; c.font = "900 " + (T * .7 | 0) + "px sans-serif"; c.textAlign = "center"; c.fillText("♥", px, py + T * .25 + Math.sin(t * 3 + x) * 2); c.textAlign = "start"; }
  else { box(c, px - T * .2, py - T * .1, T * .4, T * .38, "#3a3d4d", 3); c.fillStyle = "#ffd84d"; c.beginPath(); c.arc(px, py + T * .05, T * .1, 0, 7); c.fill(); c.fillStyle = "rgba(255,216,77,.12)"; c.beginPath(); c.moveTo(px, py); c.lineTo(px - T * .7, py - T * 1.4); c.lineTo(px + T * .7, py - T * 1.4); c.fill(); }
}
function tegnMaal(c, x, y, T) { const px = x * T, py = y * T; c.strokeStyle = "#fff"; c.lineWidth = 4; c.strokeRect(px + 4, py - T * .2, T - 8, T * 1.3); c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 1; for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(px + 4, py - T * .2 + k * T * .26); c.lineTo(px + T - 4, py - T * .2 + k * T * .26); c.stroke(); } }
function tegnHus(c, h, T, t, nat) {
  const th = TEMA[ORDEN[h.vi]], [mur, tag] = th.hus[h.n % th.hus.length], px = h.x * T, py = h.y * T, w = h.w * T, hh = h.h * T;
  c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(px + 6, py + hh - 4, w, 10);
  box(c, px + 2, py + T * .45, w - 4, hh - T * .45, mur, 4);
  /* tag */
  box(c, px - 2, py - T * .15, w + 4, T * .75, tag, 6);
  c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(px + 2, py - T * .1, w - 4, 4);
  /* vinduer */
  const lys = nat > .1;
  for (let yy = 1; yy < h.h; yy++) for (let xx = 0; xx < h.w; xx++) {
    if (yy === h.h - 1 && xx === Math.floor(h.w / 2)) continue;
    const on = lys ? hash(h.x + xx, h.y + yy + Math.floor(t / 4)) < .6 : true;
    box(c, px + xx * T + T * .25, py + yy * T + T * .05, T * .5, T * .45, on ? (lys ? "#ffd86b" : ORDEN[h.vi] === "K5" ? "#5fb8ff" : "#bfe6ff") : "#2a2238", 2);
  }
  /* dør */
  const dx = px + Math.floor(h.w / 2) * T + T * .22;
  box(c, dx, py + hh - T * .78, T * .56, T * .78, ORDEN[h.vi] === "K4" ? "#7b5cff" : "#6b4226", 3);
  if (ORDEN[h.vi] === "K5" && h.n % 2 === 0) { box(c, px + w / 2 - T * .7, py + T * .05, T * 1.4, T * .38, Math.sin(t * 4) > 0 ? "#ff3b3b" : "#8a1f1f", 4); c.fillStyle = "#fff"; c.font = "900 " + (T * .26 | 0) + "px Nunito,sans-serif"; c.textAlign = "center"; c.fillText("ON AIR", px + w / 2, py + T * .33); c.textAlign = "start"; }
  if (ORDEN[h.vi] === "K4") { box(c, px + T * .2, py + T * .6, T * .8, T * .5, "#1e1f2b", 4); c.fillStyle = "#ff5fa2"; c.font = "900 " + (T * .3 | 0) + "px sans-serif"; c.fillText("♥" + (12 + h.n * 7), px + T * .26, py + T * .97); }
}
/* ting på et sted: opslagstavle, seddel, bænk, skilt, dør, telefon, person og specielle steder */
function tegnTing(c, o, T, t) {
  if (o.ting === "port") return;
  const px = o.x * T + T / 2, py = o.y * T + T / 2;
  c.lineWidth = 2; c.strokeStyle = INK;
  c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(px, py + T * .38, T * .38, T * .12, 0, 0, 7); c.fill();
  const tt = o.ting;
  if (tt === "person" || tt === "npc") return tegnPerson(c, px, py, T, o.farve || "#9b5de5", t, o.hat, o.gaar);
  if (tt === "smed") {   /* Sætningssmeden: person bag en ambolt */
    tegnPerson(c, px - T * .18, py - T * .05, T, "#5b3a2e", t, "#ff8a2a");
    box(c, px - T * .05, py + T * .02, T * .5, T * .16, "#5d6475", 3); box(c, px + T * .07, py + T * .16, T * .26, T * .2, "#3a3f4b", 2);
    const sl = Math.sin(t * 5) > .6; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(px + T * .38, py - T * (sl ? .35 : .15)); c.lineTo(px + T * .2, py - T * (sl ? .05 : .02)); c.stroke();
    if (sl) { c.fillStyle = "#ffd84d"; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(px + T * (.1 + .12 * k), py - T * (.1 + .08 * (k % 2)), 2, 0, 7); c.fill(); } }
    return;
  }
  if (tt === "lys") { box(c, px - T * .09, py - T * .2, T * .18, T * .5, "#fffbe8", 2); c.fillStyle = "rgba(255,200,80," + (.35 + .2 * Math.sin(t * 7 + o.x)) + ")"; c.beginPath(); c.arc(px, py - T * .32, T * .28, 0, 7); c.fill(); c.fillStyle = "#ff8a2a"; c.beginPath(); c.ellipse(px, py - T * .3, T * .06, T * .12, 0, 0, 7); c.fill(); return; }
  if (tt === "avis") { c.save(); c.translate(px, py + T * .05); c.rotate(.12 + Math.sin(t * 3 + o.x) * .08); box(c, -T * .3, -T * .22, T * .6, T * .44, "#f1ece0", 2); c.fillStyle = INK; c.fillRect(-T * .22, -T * .14, T * .44, 4); c.fillStyle = "#9fb0cf"; for (let k = 0; k < 3; k++) c.fillRect(-T * .22, -T * .02 + k * T * .08, T * .44, 2); c.restore(); return; }
  if (tt === "hashtag" || tt === "troeje") { const b = Math.sin(t * 4 + o.x) * 3; if (tt === "troeje") { box(c, px - T * .26, py - T * .22 + b, T * .52, T * .46, "#e2504c", 4); c.fillStyle = "#fff"; c.font = "900 " + (T * .26 | 0) + "px Nunito,sans-serif"; c.textAlign = "center"; c.fillText(String((o.nr || 7)), px, py + T * .1 + b); c.textAlign = "start"; return; }
    c.fillStyle = "#7b5cff"; c.font = "900 " + (T * .62 | 0) + "px Nunito,sans-serif"; c.textAlign = "center"; c.fillText("#", px, py + T * .2 + b); c.strokeStyle = "#fff"; c.lineWidth = 1; c.strokeText("#", px, py + T * .2 + b); c.textAlign = "start"; return; }
  if (tt === "opslagstavle") { c.fillStyle = "#6b4226"; c.fillRect(px - T * .32, py, 4, T * .4); c.fillRect(px + T * .28, py, 4, T * .4); box(c, px - T * .42, py - T * .5, T * .84, T * .62, "#d9a066", 3); c.fillStyle = "#fff"; c.fillRect(px - T * .3, py - T * .4, T * .24, T * .2); c.fillStyle = "#ffd84d"; c.fillRect(px + T * .02, py - T * .36, T * .24, T * .28); c.fillStyle = "#e2504c"; c.beginPath(); c.arc(px - T * .18, py - T * .4, 2.5, 0, 7); c.fill(); return; }
  if (tt === "seddel") { c.save(); c.translate(px, py + T * .12); c.rotate(-.18 + Math.sin(t * 2 + o.x) * .05); box(c, -T * .26, -T * .2, T * .52, T * .4, "#fffbe8", 2); c.fillStyle = "#9fb0cf"; for (let k = 0; k < 3; k++) c.fillRect(-T * .18, -T * .1 + k * T * .1, T * .36, 2); c.restore(); return; }
  if (tt === "bænk" || tt === "baenk") { box(c, px - T * .46, py - T * .05, T * .92, T * .18, "#b07040", 2); box(c, px - T * .46, py - T * .28, T * .92, T * .14, "#c98f55", 2); c.fillStyle = INK; c.fillRect(px - T * .4, py + T * .13, 3, T * .22); c.fillRect(px + T * .37, py + T * .13, 3, T * .22); box(c, px + T * .05, py - T * .12, T * .2, T * .1, "#1e1f2b", 2); return; }
  if (tt === "skilt") { c.fillStyle = "#6b4226"; c.fillRect(px - 2, py - T * .2, 4, T * .6); box(c, px - T * .4, py - T * .55, T * .8, T * .36, "#ffd84d", 3); c.fillStyle = INK; c.fillRect(px - T * .28, py - T * .4, T * .56, 2); return; }
  if (tt === "dør" || tt === "doer") { box(c, px - T * .34, py - T * .6, T * .68, T * .98, "#8a93a6", 3); box(c, px - T * .24, py - T * .5, T * .48, T * .88, "#6b4226", 2); c.fillStyle = "#ffd84d"; c.beginPath(); c.arc(px + T * .14, py - T * .05, 2.5, 0, 7); c.fill(); return; }
  if (tt === "telefon") { box(c, px - T * .2, py - T * .05, T * .4, T * .42, "#c98f55", 2); box(c, px - T * .14, py - T * .42, T * .28, T * .44, "#1e1f2b", 4); c.fillStyle = Math.sin(t * 5) > 0 ? "#5fd3ff" : "#2c4a78"; c.fillRect(px - T * .1, py - T * .36, T * .2, T * .3); return; }
  if (tt === "stortekst") { c.fillStyle = "#6b4226"; c.fillRect(px - 3, py - T * .1, 6, T * .48); box(c, px - T * .46, py - T * .7, T * .92, T * .7, "#fffbe8", 3); c.fillStyle = "#e2504c"; c.fillRect(px - T * .36, py - T * .6, T * .72, 4); c.fillStyle = "#9fb0cf"; for (let k = 0; k < 4; k++) c.fillRect(px - T * .36, py - T * .46 + k * T * .1, T * (.72 - (k === 3 ? .3 : 0)), 2); return; }
  if (tt === "oeve") { box(c, px - T * .44, py - T * .3, T * .88, T * .66, "#2f9e57", 4); c.fillStyle = "#fff"; c.font = "900 " + (T * .34 | 0) + "px Nunito,sans-serif"; c.textAlign = "center"; c.fillText("✎", px, py + T * .12); c.textAlign = "start"; box(c, px - T * .3, py - T * .62, T * .6, T * .3, "#ffd84d", 3); c.fillStyle = INK; c.font = "900 " + (T * .2 | 0) + "px Nunito,sans-serif"; c.textAlign = "center"; c.fillText("ØV", px, py - T * .41); c.textAlign = "start"; return; }
  if (tt === "mikrofon") { c.fillStyle = INK; c.fillRect(px - 2, py - T * .3, 4, T * .66); c.fillRect(px - T * .2, py + T * .32, T * .4, 4); box(c, px - T * .12, py - T * .62, T * .24, T * .36, "#8a93a6", 8); c.fillStyle = "rgba(255,59,59," + (.25 + .2 * Math.sin(t * 3)) + ")"; c.beginPath(); c.arc(px, py - T * .4, T * .5, 0, 7); c.fill(); return; }
  /* ukendt ting: en lille kasse */
  box(c, px - T * .28, py - T * .2, T * .56, T * .5, "#c9c2b1", 3);
}
function tegnPerson(c, px, py, T, col, t, hat, walk) {
  const b = walk ? Math.abs(Math.sin(t * 12)) * 2 : Math.sin(t * 2) * 1;
  c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(px, py + T * .38, T * .28, T * .1, 0, 0, 7); c.fill();
  c.lineWidth = 2; c.strokeStyle = INK;
  box(c, px - T * .22, py - T * .08 - b, T * .44, T * .44, col, 6);
  c.fillStyle = "#f3c89a"; c.beginPath(); c.arc(px, py - T * .26 - b, T * .2, 0, 7); c.fill(); c.stroke();
  c.fillStyle = INK; c.fillRect(px - T * .09, py - T * .3 - b, 3, 3); c.fillRect(px + T * .05, py - T * .3 - b, 3, 3);
  if (hat) { c.fillStyle = hat; c.beginPath(); c.moveTo(px - T * .22, py - T * .3 - b); c.quadraticCurveTo(px, py - T * .62 - b, px + T * .22, py - T * .3 - b); c.closePath(); c.fill(); c.stroke(); c.fillRect(px + T * .1, py - T * .34 - b, T * .2, 4); }
}
function tegnSpiller(c, p, T, t) {
  const px = p.x * T, py = p.y * T;
  tegnPerson(c, px, py, T, p.jakke || "#d9a066", t, p.kasket || "#2f6fd0", p.gaar);
  if (p.glas === "lup") { c.strokeStyle = "#8a5a2a"; c.lineWidth = 3; c.beginPath(); c.arc(px + T * .3, py - T * .02, T * .1, 0, 7); c.stroke(); }
  if (p.glas === "sol" || p.glas === "runde") { c.fillStyle = p.glas === "sol" ? INK : "rgba(255,255,255,.4)"; c.fillRect(px - T * .13, py - T * .33 - (p.gaar ? 1 : 0), T * .26, 4); }
}
function tegnPort(c, x, y, T, aaben, t) {
  const px = x * T, py = y * T;
  if (aaben) { c.fillStyle = "#e8d6a8"; c.fillRect(px, py, T + 1, T + 1); return; }
  c.fillStyle = "#e8d6a8"; c.fillRect(px, py, T + 1, T + 1);
  box(c, px + 2, py + 2, T - 4, T - 4, "#8a5a2a", 3);
  c.fillStyle = "#ffd84d"; for (let k = 0; k < 3; k++) c.fillRect(px + 5 + k * (T - 10) / 2.4, py + 4, 3, T - 8);
  c.fillStyle = "#1d2b53"; c.beginPath(); c.arc(px + T / 2, py + T / 2, T * .16, 0, 7); c.fill();
  c.fillStyle = "#ffd84d"; c.fillRect(px + T / 2 - 2, py + T / 2 - 2, 4, 7);
}
function markor(c, px, py, T, tegn, t, farve) {
  const b = Math.sin(t * 4) * 3;
  c.lineWidth = 2.5; c.strokeStyle = INK;
  c.fillStyle = farve || (tegn === "!" ? "#ffd84d" : tegn === "✓" ? "#4cc985" : "#ffffff");
  c.beginPath(); c.arc(px, py - T * .95 + b, T * .26, 0, 7); c.fill(); c.stroke();
  c.fillStyle = INK; c.font = "900 " + (T * .34 | 0) + "px Nunito,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(tegn, px, py - T * .94 + b); c.textAlign = "start"; c.textBaseline = "alphabetic";
}
function etiket(c, txt, px, py, T) {
  c.font = "800 " + Math.max(11, T * .36 | 0) + "px Nunito,sans-serif"; const w = c.measureText(txt).width + 12;
  box(c, px - w / 2, py - T * .6, w, T * .5, "rgba(255,255,255,.95)", 6);
  c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, px, py - T * .35); c.textAlign = "start"; c.textBaseline = "alphabetic";
}

/* lille navneskilt under et sted, så gåden kan løses på kortet */
function skilt(c, txt, px, py, T, uden) {
  c.font = "800 " + Math.max(10, T * .25 | 0) + "px Nunito,sans-serif"; const w = c.measureText(txt).width + 8, h = Math.max(13, T * .34);
  /* REVIEW_V3 A7: ligger skiltet bag prompt-knappen (uden = {x,y,w,h} i skærm-px, ox/oy = forskydning), løftes det op over knappen */
  if (uden) { const sx = px + uden.ox, sy = py + uden.oy; if (sx + w / 2 > uden.x && sx - w / 2 < uden.x + uden.w && sy + h / 2 > uden.y && sy - h / 2 < uden.y + uden.h) py = uden.y - h / 2 - 4 - uden.oy; }
  c.fillStyle = "rgba(255,255,255,.88)"; rr(c, px - w / 2, py - h / 2, w, h, 4); c.fill(); c.lineWidth = 1; c.strokeStyle = "rgba(20,32,43,.5)"; c.stroke();
  c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, px, py + .5); c.textAlign = "start"; c.textBaseline = "alphabetic";
}
/* v = {cam:{x,y} (i felter, midt i billedet), T (px pr. felt), w, h (canvas-px), t (sek.), aabent[], synlig[vi], objs[], spiller, maal:{x,y}|null, naer:obj|null, prompt:{x,y,w,h}|null (prompt-knappen i canvas-px)} */
function tegn(c, wd, v) {
  const T = v.T, t = v.t;
  c.save();
  c.fillStyle = "#3787c6"; c.fillRect(0, 0, v.w, v.h);
  const ox = Math.round(v.w / 2 - v.cam.x * T), oy = Math.round(v.h / 2 - v.cam.y * T);
  c.translate(ox, oy);
  const x0 = Math.max(0, Math.floor(-ox / T) - 1), y0 = Math.max(0, Math.floor(-oy / T) - 2), x1 = Math.min(W - 1, Math.ceil((v.w - ox) / T) + 1), y1 = Math.min(H - 1, Math.ceil((v.h - oy) / T) + 2);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const ch = at(wd, x, y);
    if (ch === "#") tegnKant(c, wd, x, y, T, t); else if (ch === "G") { /* porten tegnes efter jorden */ c.fillStyle = "#e8d6a8"; c.fillRect(x * T, y * T, T + 1, T + 1); } else tegnJord(c, wd, x, y, T, t);
  }
  if (x0 <= 21 && y0 <= 7) tegnBane(c, T);
  /* havnen: mole og både */
  if (x0 < 24 && y1 >= 18) {
    box(c, 6 * T, 18 * T, 3 * T, 9 * T, "#a9825a", 2); for (let k = 0; k < 9; k++) { c.strokeStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.moveTo(6 * T, (18 + k) * T); c.lineTo(9 * T, (18 + k) * T); c.stroke(); }
    [[12, 22, "#e2504c"], [3, 30, "#ffd84d"], [15, 31, "#ffffff"]].forEach(([bx, by, col], k) => { const bb = Math.sin(t * 1.6 + k) * 3; c.save(); c.translate(bx * T, by * T + bb); box(c, -T, -T * .3, T * 2.2, T * .7, col, T * .3); c.fillStyle = "#6b4226"; c.fillRect(T * .1, -T * 1.4, 4, T * 1.1); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(T * .2, -T * 1.35); c.lineTo(T * .95, -T * .4); c.lineTo(T * .2, -T * .4); c.fill(); c.strokeStyle = INK; c.stroke(); c.restore(); });
    c.fillStyle = "#fff"; c.font = "900 " + (T * .6 | 0) + "px 'Patrick Hand',Nunito,sans-serif"; c.textAlign = "center"; c.fillText("Havnstrup Havn", 12 * T, 34 * T); c.textAlign = "start";
  }
  /* porte */
  for (const p of wd.porte) for (const [x, y] of p.felter) if (x >= x0 && x <= x1 && y >= y0 && y <= y1) tegnPort(c, x, y, T, v.aabent[p.vi], t);
  /* mål for klik-gå */
  if (v.maal) { c.strokeStyle = "rgba(255,216,77,.95)"; c.lineWidth = 3; c.beginPath(); c.ellipse((v.maal.x + .5) * T, (v.maal.y + .5) * T, T * .3 * (1 + .15 * Math.sin(t * 8)), T * .14, 0, 0, 7); c.stroke(); }
  /* figurer række for række (dybde) */
  const efter = new Map();
  const put = (yy, f) => { if (!efter.has(yy)) efter.set(yy, []); efter.get(yy).push(f); };
  for (const h of wd.huse) if (h.x + h.w >= x0 && h.x <= x1 && h.y + h.h >= y0 && h.y <= y1 + 1) put(h.y + h.h - 1, () => tegnHus(c, h, T, t, TEMA[ORDEN[h.vi]].nat));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const ch = at(wd, x, y), vi = wd.dist[y * W + x];
    if (ch === "T") put(y, () => tegnTrae(c, x, y, T, vi, t));
    else if (ch === "o") put(y, () => tegnPynt(c, x, y, T, vi, t));
    else if (ch === "g") put(y, () => tegnMaal(c, x, y, T));
  }
  for (const o of v.objs) if (o.x >= x0 - 1 && o.x <= x1 + 1 && o.y >= y0 - 1 && o.y <= y1 + 1) put(o.y, () => tegnTing(c, o, T, t));
  const sp = v.spiller; put(Math.floor(sp.y - .01), () => tegnSpiller(c, sp, T, t));
  [...efter.keys()].sort((a, b) => a - b).forEach(k => efter.get(k).forEach(f => f()));
  /* låste kvarterer: tåge og ??? */
  for (const id of ORDEN) {
    const vi = ORDEN.indexOf(id); if (v.synlig[vi]) continue;
    const [cx, cy] = CELLE[id], px = cx * CW * T, py = cy * CH * T;
    c.fillStyle = "rgba(29,43,83,.82)"; c.fillRect(px, py, CW * T, CH * T);
    c.fillStyle = "rgba(255,255,255,.08)"; for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(px + ((k * 137 + t * 12) % (CW * T)), py + (k * 89 % (CH * T)), T * 2.2, 0, 7); c.fill(); }
    c.fillStyle = "#fff"; c.font = "900 " + (T * 1.4 | 0) + "px 'Patrick Hand',Nunito,sans-serif"; c.textAlign = "center"; c.fillText("???", px + CW * T / 2, py + CH * T / 2); c.font = "800 " + (T * .5 | 0) + "px Nunito,sans-serif"; c.fillText("Låst kvarter", px + CW * T / 2, py + CH * T / 2 + T); c.textAlign = "start";
  }
  /* markører og navne øverst */
  for (const o of v.objs) { if (!v.synlig[o.vi]) continue; if (o.marker) markor(c, (o.x + .5) * T, (o.y + .5) * T, T, o.marker, t + o.x, o.mfarve); }
  const uden = v.prompt ? Object.assign({ox, oy}, v.prompt) : null;
  for (const o of v.objs) { if (!v.synlig[o.vi] || !o.skilt || o === v.naer) continue; skilt(c, o.label, (o.x + .5) * T, (o.y + 1) * T + T * .12, T, uden); }
  /* talebobler (v3 §4): korte replikker fra personer, der går rundt */
  for (const o of v.objs) { if (!v.synlig[o.vi] || !o.boble) continue; boble(c, o.boble, (o.x + .5) * T, (o.y + .5) * T - (o.marker ? T * .55 : 0), T); }
  if (v.naer && v.naer.label) etiket(c, v.naer.label, (v.naer.x + .5) * T, (v.naer.y + .5) * T - (v.naer.marker ? T * .7 : 0), T);
  /* nat-tone i gyserkvarteret */
  const vh = kvarterVed(wd, sp.x, sp.y); if (vh >= 0 && TEMA[ORDEN[vh]].nat) { c.restore(); c.save(); c.fillStyle = "rgba(20,10,40," + TEMA[ORDEN[vh]].nat * .6 + ")"; c.fillRect(0, 0, v.w, v.h); const gx = v.w / 2 + (sp.x - v.cam.x) * T, gy = v.h / 2 + (sp.y - v.cam.y) * T; const g = c.createRadialGradient(gx, gy, T, gx, gy, T * 6); g.addColorStop(0, "rgba(255,220,150,.18)"); g.addColorStop(1, "rgba(255,220,150,0)"); c.fillStyle = g; c.fillRect(0, 0, v.w, v.h); }
  c.restore();
}
/* minikort: kun åbne kvarterer vises; spiller, løste steder og "!" */
function minikort(c, wd, box0, info) {
  const s = Math.min(box0.w / W, box0.h / H), ox = box0.x, oy = box0.y;
  c.save();
  c.fillStyle = "rgba(20,32,43,.85)"; c.fillRect(ox - 4, oy - 4, W * s + 8, H * s + 8);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const vi = wd.dist[y * W + x], ch = at(wd, x, y);
    if (vi >= 0 && !info.synlig[vi]) { c.fillStyle = "#33405e"; }
    else if (vi < 0) c.fillStyle = "#3787c6";
    else if (ch === "#") c.fillStyle = "#1d2b53";
    else if (ch === "B") c.fillStyle = TEMA[ORDEN[vi]].hus[0][1];
    else if (ch === "T") c.fillStyle = "#2f7d3a";
    else if (ch === "~") c.fillStyle = "#5fb8ff";
    else if (ch === "=") c.fillStyle = TEMA[ORDEN[vi]].vej[0];
    else if (ch === "G") c.fillStyle = info.aabent[PORTE.find(p => p.felter.some(f => f[0] === x && f[1] === y)).vi] ? "#e8d6a8" : "#ffd84d";
    else c.fillStyle = TEMA[ORDEN[vi]].jord[0];
    c.fillRect(ox + x * s, oy + y * s, Math.ceil(s), Math.ceil(s));
  }
  c.font = "800 " + Math.max(9, s * 1.6 | 0) + "px Nunito,sans-serif"; c.textAlign = "center";
  ORDEN.forEach((id, vi) => { const [cx, cy] = CELLE[id]; const tx = ox + (cx * CW + CW / 2) * s, ty = oy + (cy * CH + 2.4) * s; const n = info.synlig[vi] ? TEMA[id].navn : "???"; c.fillStyle = "rgba(255,255,255,.9)"; const w = c.measureText(n).width + 8; c.fillRect(tx - w / 2, ty - s * 1.6, w, s * 2.2); c.fillStyle = INK; c.fillText(n, tx, ty); });
  c.textAlign = "start";
  for (const o of info.objs) { if (!info.synlig[o.vi] || !o.marker) continue; c.fillStyle = o.marker === "!" ? "#ffd84d" : o.marker === "✓" ? "#4cc985" : "#ffffff"; c.fillRect(ox + o.x * s - 1, oy + o.y * s - 1, s + 2, s + 2); }
  c.fillStyle = "#ff3b3b"; c.beginPath(); c.arc(ox + info.spiller.x * s, oy + info.spiller.y * s, Math.max(3, s * 1.1), 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
  c.restore();
  return {s, ox, oy};
}

const API = {W, H, CW, CH, KORT, CELLE, ORDEN, PORTE, PLADSER, TEMA, placer, lav, at, fast, sti, nabo, flyt, kvarterVed, tegn, minikort, GAA, ledige, vaelgFelter, rute, gaaRute, boble};
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.VERDEN = API;
})(typeof window !== "undefined" ? window : globalThis);
