/* Holdkampens fælles gulv (v3) – deles af værten (projektoren) og eleven. Ren logik + canvas-tegning, ingen netværk.
   - lag(k, seed): kortet for k hold (deterministisk – værten sender kun k og seed, så kortet er ens hos alle).
   - skridt(L, e, dt): flyt en figur (retning vx/vy fra taster eller mål tx/ty fra klik) med kollision mod væg og møbler.
     Samme funktion kører hos eleven (egen figur), hos værten og hos de andre elever (dead reckoning: man sender kun,
     når retning/mål ændres, og alle regner figuren videre selv).
   - tegn(ctx, L, o): tegner gulvet, holdenes hjørner med dør, sedler, tekstkister, smedjen og figurerne.
   - SMEDJE: emner + ordkort til Sætningssmedjen (runde 3). farv(tekst, S): sætningen farvet som i saetning_demo.html. */
(function (root) {
"use strict";
const W = 1600, H = 1000, PR = 16, FART = 260;
const R_SEDDEL = 75, R_KISTE = 75, R_DOER = 140, R_SMEDJE = 150;
/* trafik (Supabase tæller 1 pr. afsendelse + 1 pr. modtager): */
const POS_MIN_MS = 250;         /* højst 4 positioner/sek. pr. elev – og kun når retning/mål ændres (+ hvert 2. sek. under gang) */
const POS_BUDGET = 6;           /* positioner/sek. i alt for hele klassen (= 12 beskeder/sek.); værten hæver intervallet, når mange går */
const VAERT_BUDGET = 10;        /* beskeder/sek. til værtens samlede tilstand (1 + antal modtagere pr. udsendelse); v3.1: 16 → 10 – eleverne regner figurerne videre og glider blødt */
const VAERT_SPAND = 30;         /* v3.1: værtens egne afsendelser (privat + tilstand) i alt højst ca. 30 beskeder/sek. (token-bucket) */
const STI_MAKS = 6;             /* v3.1: et klik sender hele stien (højst 6 knæk) i én besked */
const TRAF_LOFT = 46;           /* værten udsætter sin samlede tilstand, hvis den sidste sekund allerede har talt så mange beskeder */
const BW = 200, BH = 150;
const FARVER = ["#e4572e", "#2e86de", "#16a34a", "#9333ea", "#f59e0b", "#0d9488", "#db2777", "#475569", "#65a30d", "#c2410c", "#0284c7", "#be123c"];
/* 12 hjørner/pladser langs kanten: først de 4 hjørner, så midten af siderne, så resten af top og bund */
const PLADS = [[0, 0, "t"], [W - BW, H - BH, "b"], [W - BW, 0, "t"], [0, H - BH, "b"], [700, 0, "t"], [700, H - BH, "b"], [0, 425, "l"], [W - BW, 425, "r"],
  [350, 0, "t"], [1050, H - BH, "b"], [1050, 0, "t"], [350, H - BH, "b"]];
const HIND = [
  {x: 300, y: 255, w: 230, h: 34, s: "reol"}, {x: 1070, y: 255, w: 230, h: 34, s: "reol"},
  {x: 300, y: 711, w: 230, h: 34, s: "reol"}, {x: 1070, y: 711, w: 230, h: 34, s: "reol"},
  {x: 560, y: 430, w: 70, h: 140, s: "bord"}, {x: 970, y: 430, w: 70, h: 140, s: "bord"},
  {x: 240, y: 470, w: 44, h: 44, s: "plante"}, {x: 1316, y: 470, w: 44, h: 44, s: "plante"},
  {x: 766, y: 482, w: 68, h: 36, s: "ambolt"}];
const SMEDJE_POS = {x: 800, y: 500};

function rng(seed) { let a = (seed >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function iRekt(x, y, r, R, pad) { const p = pad || 0; const cx = Math.max(R.x - p, Math.min(x, R.x + R.w + p)), cy = Math.max(R.y - p, Math.min(y, R.y + R.h + p)); return (x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r; }

function lag(k, seed) {
  k = Math.max(1, Math.min(12, k | 0));
  const R = rng(seed || 1);
  const baser = [];
  for (let i = 0; i < k; i++) {
    const [x, y, side] = PLADS[i], b = {x, y, w: BW, h: BH, side, farve: FARVER[i]};
    b.dx = side === "l" ? x + BW : side === "r" ? x : x + BW / 2;
    b.dy = side === "t" ? y + BH : side === "b" ? y : y + BH / 2;
    baser.push(b);
  }
  const L = {W, H, k, seed, baser, hind: HIND, smedje: SMEDJE_POS, sedler: [], kister: []};
  /* kandidater: frie punkter på gulvet (ikke i et hjørne, ikke ved smedjen, ikke i møbler) */
  const kand = [];
  for (let y = 70; y <= H - 70; y += 60) for (let x = 70; x <= W - 70; x += 60) {
    const p = {x, y};
    if (PLADS.some(([bx, by]) => iRekt(x, y, 1, {x: bx, y: by, w: BW, h: BH}, 40))) continue;
    if (d2(p, SMEDJE_POS) < 210 || HIND.some(h => iRekt(x, y, 30, h, 0))) continue;
    kand.push(p);
  }
  /* holdenes døre: kister og sedler ligger ikke lige ved en dør (døren skal være et tydeligt samlingssted) */
  const doere = baser.map(b => ({x: b.dx, y: b.dy}));
  const vaekFraDoer = (p, m) => doere.every(d => d2(p, d) > m);
  const valgt = [];
  /* tilfældigt frit punkt, der opfylder ok (kravene lempes undervejs); ellers det frie punkt længst fra alt det valgte */
  const tag = ok => {
    for (let f = 0; f < 600; f++) { const p = kand[Math.floor(R() * kand.length)]; if (ok(p, f)) { valgt.push(p); return {x: p.x, y: p.y}; } }
    let best = kand[0], bd = -1; for (const p of kand) { const m = Math.min(1e9, ...valgt.map(q => d2(p, q)), ...doere.map(q => d2(p, q) * 1.3)); if (m > bd) { bd = m; best = p; } }
    valgt.push(best); return {x: best.x, y: best.y};
  };
  for (let i = 0; i < 8; i++) L.kister.push(tag((p, f) => vaekFraDoer(p, 175) && valgt.every(q => d2(p, q) > (f < 400 ? 300 : 150))));
  for (let t = 0; t < k; t++) {
    const b = baser[t], s = [];
    for (let j = 0; j < 4; j++) s.push(tag((p, f) => d2(p, {x: b.dx, y: b.dy}) > (f < 300 ? 420 : 250) && vaekFraDoer(p, 175) && valgt.every(q => d2(p, q) > (f < 450 ? 120 : 70)) && s.every(q => d2(p, q) > (f < 300 ? 260 : 120))));
    L.sedler.push(s);
  }
  return L;
}
function kollider(L, x, y) {
  if (x < PR || y < PR || x > W - PR || y > H - PR) return true;
  for (const h of HIND) if (iRekt(x, y, PR, h, 0)) return true;
  return false;
}
/* startplads: i en ring om smedjen, i retning af holdets hjørne – så man skal gå ud til sedlerne og hjem til døren */
function start(L, t, j) {
  const b = L.baser[t] || L.baser[0], a = Math.atan2(b.dy - SMEDJE_POS.y, b.dx - SMEDJE_POS.x);
  const px = -Math.sin(a), py = Math.cos(a), off = ((j | 0) % 5 - 2) * 36;
  for (let r = 180; r < 700; r += 20) { const x = SMEDJE_POS.x + Math.cos(a) * r + px * off, y = SMEDJE_POS.y + Math.sin(a) * r + py * off; if (!kollider(L, x, y) && !vedDoer(L, t, x, y) && !vedSmedje(x, y)) return {x: Math.round(x), y: Math.round(y)}; }
  return {x: 800, y: 300};
}
/* ét skridt: retning (vx, vy) fra taster eller mål (tx, ty) fra klik/tryk; glider langs væggen (x og y hver for sig) */
function skridt(L, e, dt) {
  let dx = e.vx || 0, dy = e.vy || 0, maks = Infinity;
  if (e.tx != null) {
    let ax = e.tx - e.x, ay = e.ty - e.y, d = Math.hypot(ax, ay);
    /* v3.1: målet er nået – gå videre til næste knæk på stien (stien sendes samlet i én besked) */
    while (d < 3 && e.sti && e.sti.length) { const w = e.sti.shift(); e.tx = w.x; e.ty = w.y; ax = e.tx - e.x; ay = e.ty - e.y; d = Math.hypot(ax, ay); }
    if (d < 3) { e.tx = e.ty = null; return false; }
    dx = ax / d; dy = ay / d; maks = d;
  }
  const n = Math.hypot(dx, dy); if (!n || !(dt > 0)) return false;
  dx /= n; dy /= n;
  const s = Math.min(FART * Math.min(dt, 0.5), maks), trin = Math.max(1, Math.ceil(s / 6));
  let flyttet = false;
  const st = s / trin;
  for (let i = 0; i < trin; i++) {
    const sx = dx * st, sy = dy * st;
    if (!kollider(L, e.x + sx, e.y + sy)) { e.x += sx; e.y += sy; flyttet = true; continue; }
    let ok = false;
    if (sx && !kollider(L, e.x + sx, e.y) && Math.abs(dx) > .25) { e.x += sx; ok = true; }
    else if (sy && !kollider(L, e.x, e.y + sy) && Math.abs(dy) > .25) { e.y += sy; ok = true; }
    /* på vej mod et mål: gå uden om møblet (prøv skrå retninger) */
    if (!ok && e.tx != null) for (const v of [.6, -.6, 1.1, -1.1, 1.57, -1.57]) {
      const rx = Math.cos(v) * dx - Math.sin(v) * dy, ry = Math.sin(v) * dx + Math.cos(v) * dy;
      if (!kollider(L, e.x + rx * st, e.y + ry * st)) { e.x += rx * st; e.y += ry * st; ok = true; break; }
    }
    if (ok) flyttet = true; else break;
  }
  if (!flyttet && e.tx != null) { e.tx = e.ty = null; if (e.sti) e.sti.length = 0; }   /* kørt fast i et møbel: stop */
  return flyttet;
}
/* klik/tryk: korteste vej uden om møblerne (A* på et gitter à 20, derefter rettet ud), så figuren går med få knæk.
   Eleven sender kun næste knæk som mål – de andre går bare lige mod det. */
const G = 20, GW = W / G, GH = H / G;
let FRI = null;
function fri(L) { if (FRI) return FRI; FRI = new Uint8Array(GW * GH); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) FRI[y * GW + x] = kollider(L, x * G + G / 2, y * G + G / 2) ? 0 : 1; return FRI; }
function frit(L, x0, y0, x1, y1) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 6); for (let i = 1; i <= n; i++) if (kollider(L, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; }
function sti(L, x0, y0, x1, y1) {
  x1 = Math.max(PR + 1, Math.min(W - PR - 1, x1)); y1 = Math.max(PR + 1, Math.min(H - PR - 1, y1));
  if (frit(L, x0, y0, x1, y1)) return [{x: x1, y: y1}];
  const F = fri(L), c = (x, y) => Math.max(0, Math.min(GW - 1, Math.floor(x / G))) + Math.max(0, Math.min(GH - 1, Math.floor(y / G))) * GW;
  let s = c(x0, y0), m = c(x1, y1);
  if (!F[m]) { let best = -1, bd = 1e9; for (let i = 0; i < F.length; i++) if (F[i]) { const d = Math.hypot((i % GW) * G + G / 2 - x1, Math.floor(i / GW) * G + G / 2 - y1); if (d < bd) { bd = d; best = i; } } if (best < 0) return []; m = best; x1 = (m % GW) * G + G / 2; y1 = Math.floor(m / GW) * G + G / 2; }
  const g = new Float32Array(F.length).fill(1e9), fra = new Int32Array(F.length).fill(-1), luk = new Uint8Array(F.length);
  g[s] = 0;
  const h = i => Math.hypot((i % GW) - (m % GW), Math.floor(i / GW) - Math.floor(m / GW));
  /* binær hob på f = g + h */
  const hob = [], f = [];
  const op = (n, v) => { hob.push(n); f.push(v); let i = hob.length - 1; while (i) { const p = (i - 1) >> 1; if (f[p] <= f[i]) break; [hob[p], hob[i]] = [hob[i], hob[p]]; [f[p], f[i]] = [f[i], f[p]]; i = p; } };
  const ned = () => { const top = hob[0], ln = hob.pop(), lf = f.pop(); if (hob.length) { hob[0] = ln; f[0] = lf; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let k = i; if (a < hob.length && f[a] < f[k]) k = a; if (b < hob.length && f[b] < f[k]) k = b; if (k === i) break; [hob[k], hob[i]] = [hob[i], hob[k]]; [f[k], f[i]] = [f[i], f[k]]; i = k; } } return top; };
  op(s, h(s));
  const aaben = {push: n => op(n, g[n] + h(n))};
  while (hob.length) {
    const cur = ned(); if (cur === m) break; if (luk[cur]) continue; luk[cur] = 1;
    const cx = cur % GW, cy = Math.floor(cur / GW);
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = cx + ax, ny = cy + ay; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const n = ny * GW + nx; if (!F[n] || luk[n]) continue;
      if (ax && ay && (!F[cy * GW + nx] || !F[ny * GW + cx])) continue;
      const ng = g[cur] + (ax && ay ? 1.414 : 1); if (ng < g[n]) { g[n] = ng; fra[n] = cur; aaben.push(n); }
    }
  }
  if (fra[m] < 0 && m !== s) return [];
  const pkt = []; for (let i = m; i >= 0 && i !== s; i = fra[i]) pkt.unshift({x: (i % GW) * G + G / 2, y: Math.floor(i / GW) * G + G / 2});
  pkt[pkt.length - 1] = {x: x1, y: y1};
  /* ret ud: spring knæk over, når der er frit udsyn */
  const ud = []; let ax = x0, ay = y0, i = 0;
  while (i < pkt.length) { let j = pkt.length - 1; while (j > i && !frit(L, ax, ay, pkt[j].x, pkt[j].y)) j--; ud.push(pkt[j]); ax = pkt[j].x; ay = pkt[j].y; i = j + 1; }
  return ud.map(p => ({x: Math.round(p.x), y: Math.round(p.y)}));
}
/* hvad står figuren ved? (tættest først) t = figurens hold-indeks */
function naer(L, x, y, t, smedjeAktiv) {
  const p = {x, y}, c = [];
  (L.sedler[t] || []).forEach((s, k) => { const d = d2(p, s); if (d < R_SEDDEL) c.push({slags: "seddel", t, k, d}); });
  L.sedler.forEach((ss, u) => { if (u !== t) ss.forEach((s, k) => { const d = d2(p, s); if (d < R_SEDDEL) c.push({slags: "fremmed", t: u, k, d: d + 5}); }); });
  L.kister.forEach((s, i) => { const d = d2(p, s); if (d < R_KISTE) c.push({slags: "kiste", i, d}); });
  const b = L.baser[t]; if (b) { const d = d2(p, {x: b.dx, y: b.dy}); if (d < R_DOER) c.push({slags: "doer", t, d: d - 200}); }   /* døren vinder altid */
  { const d = d2(p, SMEDJE_POS); if (d < R_SMEDJE) c.push({slags: "smedje", d: d + (smedjeAktiv ? 0 : 40)}); }
  c.sort((a, b) => a.d - b.d);
  return c[0] || null;
}
const vedDoer = (L, t, x, y) => !!L.baser[t] && Math.hypot(x - L.baser[t].dx, y - L.baser[t].dy) < R_DOER;
const vedSmedje = (x, y) => Math.hypot(x - SMEDJE_POS.x, y - SMEDJE_POS.y) < R_SMEDJE;
/* pakning til netværket: [x, y, vx·100, vy·100, tx, ty, (resten af stien: x1, y1, x2, y2 …)] som heltal (tx = -1: intet mål) */
const pak = e => { const a = [Math.round(e.x), Math.round(e.y), Math.round((e.vx || 0) * 100), Math.round((e.vy || 0) * 100), e.tx == null ? -1 : Math.round(e.tx), e.tx == null ? -1 : Math.round(e.ty)];
  if (e.tx != null && e.sti) e.sti.slice(0, STI_MAKS - 1).forEach(w => a.push(Math.round(w.x), Math.round(w.y))); return a; };
function udpak(a) {
  if (!Array.isArray(a) || a.length < 6 || a.length > 6 + 2 * STI_MAKS || a.length % 2) return null; const n = a.map(Number); if (n.some(v => !Number.isFinite(v))) return null;
  const o = {x: n[0], y: n[1], vx: n[2] / 100, vy: n[3] / 100, tx: n[4] < 0 ? null : n[4], ty: n[4] < 0 ? null : n[5], sti: []};
  if (o.tx != null) for (let i = 6; i < n.length; i += 2) o.sti.push({x: Math.max(0, Math.min(W, n[i])), y: Math.max(0, Math.min(H, n[i + 1]))});
  return o; }
/* værens trafikstyring: interval mellem positioner pr. elev (ms) ud fra hvor mange der går, og mellem samlede tilstande */
const posInterval = gaaere => Math.min(5000, Math.max(POS_MIN_MS, Math.round(gaaere * 1000 / POS_BUDGET)));
const vaertInterval = modtagere => Math.min(4000, Math.max(250, Math.round((1 + modtagere) * 1000 / VAERT_BUDGET)));

/* ---------------- tegning ---------------- */
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const INK = "#1d2b53";
function etiket(c, txt, x, y, size, bg, fg) {
  c.font = "800 " + size + "px Nunito, system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  const w = c.measureText(txt).width + size * .8, h = size * 1.35;
  rr(c, x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = bg || "rgba(255,255,255,.92)"; c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
  c.fillStyle = fg || INK; c.fillText(txt, x, y + 1);
}
/* o = {bw, bh, sk, cx, cy, tid, hold:[{navn, aaben, lukket, dele:[loest×4]}], mitHold, mineDele:[k], spillere:[{x,y,farve,navn,on,mig}], smedjeAktiv, smedjeTekst, pile:[{x,y}]} */
function tegn(c, L, o) {
  const sk = o.sk, ox = o.bw / 2 - o.cx * sk, oy = o.bh / 2 - o.cy * sk, t = o.tid || 0;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#2b3550"; c.fillRect(0, 0, o.bw, o.bh);
  c.setTransform(sk, 0, 0, sk, ox, oy);
  /* gulvbrædder */
  c.fillStyle = "#f3e7cf"; c.fillRect(0, 0, W, H);
  c.fillStyle = "#ecdcbc"; for (let y = 0; y < H; y += 50) if ((y / 50) % 2) c.fillRect(0, y, W, 50);
  c.strokeStyle = "rgba(120,90,50,.18)"; c.lineWidth = 1; for (let y = 0; y <= H; y += 50) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.lineWidth = 8; c.strokeStyle = INK; c.strokeRect(-4, -4, W + 8, H + 8);
  /* hjørner + døre */
  L.baser.forEach((b, i) => {
    const h = (o.hold || [])[i] || {};
    c.globalAlpha = i === o.mitHold ? .42 : .26; c.fillStyle = b.farve; rr(c, b.x + 6, b.y + 6, b.w - 12, b.h - 12, 18); c.fill(); c.globalAlpha = 1;
    c.lineWidth = i === o.mitHold ? 5 : 3; c.strokeStyle = b.farve; c.stroke();
    etiket(c, h.navn || "Hold " + (i + 1), b.x + b.w / 2, b.side === "t" ? b.y + 36 : b.side === "b" ? b.y + b.h - 36 : b.y + 30, 17, "#fff", b.farve);
    const v = b.side === "l" || b.side === "r", dw = v ? 16 : 70, dh = v ? 70 : 16;
    c.fillStyle = h.aaben ? "#4cc985" : "#8a5a2b"; rr(c, b.dx - dw / 2, b.dy - dh / 2, dw, dh, 5); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.font = "26px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    const ix = b.dx + (b.side === "l" ? 26 : b.side === "r" ? -26 : 0), iy = b.dy + (b.side === "t" ? 26 : b.side === "b" ? -26 : 0);
    c.fillText(h.aaben ? "🔓" : h.lukket ? "⛔" : "🔒", ix, iy);
  });
  /* møbler */
  HIND.forEach(h => {
    if (h.s === "ambolt") return;
    c.fillStyle = h.s === "reol" ? "#8d6e63" : h.s === "bord" ? "#b08968" : "#4f9d58";
    rr(c, h.x, h.y, h.w, h.h, h.s === "plante" ? 22 : 6); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    if (h.s === "reol") { const farv = ["#e4572e", "#2e86de", "#f59e0b", "#16a34a", "#9333ea"]; for (let x = h.x + 8, i = 0; x < h.x + h.w - 10; x += 14, i++) { c.fillStyle = farv[i % 5]; c.fillRect(x, h.y + 6, 9, h.h - 12); } }
  });
  /* smedjen */
  { const s = SMEDJE_POS, aktiv = !!o.smedjeAktiv;
    if (aktiv) { const g = c.createRadialGradient(s.x, s.y, 10, s.x, s.y, R_SMEDJE); g.addColorStop(0, "rgba(255,140,40," + (.45 + .15 * Math.sin(t / 300)) + ")"); g.addColorStop(1, "rgba(255,140,40,0)"); c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, R_SMEDJE, 0, 7); c.fill(); }
    c.setLineDash([10, 8]); c.lineWidth = 3; c.strokeStyle = aktiv ? "#c2410c" : "rgba(29,43,83,.35)"; c.beginPath(); c.arc(s.x, s.y, R_SMEDJE - 10, 0, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#3f4756"; rr(c, 766, 482, 68, 36, 6); c.fill(); c.fillStyle = "#5b6577"; rr(c, 756, 478, 88, 14, 5); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; rr(c, 766, 482, 68, 36, 6); c.stroke();
    etiket(c, aktiv ? "⚒ Sætningssmedjen" : "⚒ Smedjen åbner i runde 3", s.x, s.y + 62, 15, aktiv ? "#ffd84d" : "rgba(255,255,255,.85)");
  }
  /* tekstkister */
  L.kister.forEach(k => {
    c.fillStyle = "#a0522d"; rr(c, k.x - 22, k.y - 14, 44, 30, 5); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.fillStyle = "#c46a3a"; rr(c, k.x - 22, k.y - 20, 44, 12, 5); c.fill(); c.stroke();
    c.fillStyle = "#ffd84d"; c.fillRect(k.x - 4, k.y - 10, 8, 9);
  });
  /* sedler (alle kan se dem – kun den rette elev kan åbne sin) */
  L.sedler.forEach((ss, i) => ss.forEach((s, k) => {
    const h = (o.hold || [])[i] || {}, loest = h.dele && h.dele[k], mine = i === o.mitHold && (o.mineDele || []).includes(k);
    const bob = mine && !loest ? Math.sin(t / 250 + k) * 3 : 0;
    c.save(); c.translate(s.x, s.y + bob); c.rotate(((k * 37 + i * 11) % 20 - 10) * Math.PI / 180);
    if (mine && !loest) { c.fillStyle = "rgba(255,216,77,.55)"; c.beginPath(); c.arc(0, 0, 30, 0, 7); c.fill(); }
    c.fillStyle = loest ? "#d9f3e2" : "#fffdf5"; c.fillRect(-14, -18, 28, 36); c.lineWidth = 2.5; c.strokeStyle = INK; c.strokeRect(-14, -18, 28, 36);
    c.fillStyle = L.baser[i] ? L.baser[i].farve : "#999"; c.fillRect(-14, -18, 28, 7);
    c.fillStyle = INK; c.font = "900 15px Nunito, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(loest ? "✓" : String(k + 1), 0, 5);
    c.restore();
  }));
  /* figurer – v3.1: navneskilte, der ville dække hinanden (fx ved døren), stables opad */
  const ns = o.navneStr || 14, skilte = [];
  const skiltY = p => { c.font = "800 " + ns + "px Nunito, system-ui, sans-serif"; const w = c.measureText((p.navn || "") + (p.on === false ? " 💤" : "")).width + ns * .8, h = ns * 1.35;
    let y = p.y - PR - 14; for (let f = 0; f < 8; f++) { const k = skilte.find(s => Math.abs(s.x - p.x) < (s.w + w) / 2 && Math.abs(s.y - y) < (s.h + h) / 2); if (!k) break; y = k.y - (k.h + h) / 2 - 2; }
    skilte.push({x: p.x, y, w, h}); return y; };
  const fig = (o.spillere || []).slice().sort((a, b) => a.y - b.y), ly = new Map();
  fig.slice().sort((a, b) => (b.mig ? 1 : 0) - (a.mig ? 1 : 0) || b.y - a.y).forEach(p => ly.set(p, skiltY(p)));
  fig.forEach(p => {
    c.globalAlpha = p.on === false ? .4 : 1;
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(p.x, p.y + PR - 2, PR * .9, PR * .35, 0, 0, 7); c.fill();
    if (p.mig) { c.lineWidth = 5; c.strokeStyle = "#ffd84d"; c.beginPath(); c.arc(p.x, p.y, PR + 6, 0, 7); c.stroke(); }
    c.fillStyle = p.farve || "#888"; c.beginPath(); c.arc(p.x, p.y, PR, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(p.x - 5, p.y - 3, 4, 0, 7); c.arc(p.x + 5, p.y - 3, 4, 0, 7); c.fill();
    c.fillStyle = INK; c.beginPath(); c.arc(p.x - 5 + (p.ret || 0) * 1.5, p.y - 3, 2, 0, 7); c.arc(p.x + 5 + (p.ret || 0) * 1.5, p.y - 3, 2, 0, 7); c.fill();
    const y = ly.get(p);
    if (y < p.y - PR - 20) { c.strokeStyle = "rgba(29,43,83,.45)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x, p.y - PR); c.lineTo(p.x, y + ns * .6); c.stroke(); }
    etiket(c, (p.navn || "") + (p.on === false ? " 💤" : ""), p.x, y, ns, p.mig ? "#ffd84d" : "rgba(255,255,255,.92)");
    c.globalAlpha = 1;
  });
  /* pile: mål uden for skærmen vises som pil i kanten, mål på skærmen som en hoppende markør */
  c.setTransform(1, 0, 0, 1, 0, 0);
  (o.pile || []).forEach(m => {
    const sx = ox + m.x * sk, sy = oy + m.y * sk, pad = 26;
    if (sx > pad && sy > pad && sx < o.bw - pad && sy < o.bh - pad) {
      const b = Math.sin(t / 200) * 4; c.fillStyle = m.farve || "#ffd84d"; c.strokeStyle = INK; c.lineWidth = 2;
      c.beginPath(); c.moveTo(sx, sy - 30 * sk - 6 + b); c.lineTo(sx - 9, sy - 30 * sk - 20 + b); c.lineTo(sx + 9, sy - 30 * sk - 20 + b); c.closePath(); c.fill(); c.stroke();
      return;
    }
    const cx = o.bw / 2, cy = o.bh / 2, a = Math.atan2(sy - cy, sx - cx);
    const f = Math.min((o.bw / 2 - pad) / Math.abs(Math.cos(a) || 1e-6), (o.bh / 2 - pad) / Math.abs(Math.sin(a) || 1e-6));
    const px = cx + Math.cos(a) * f, py = cy + Math.sin(a) * f;
    c.save(); c.translate(px, py); c.rotate(a);
    c.fillStyle = m.farve || "#ffd84d"; c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -13); c.lineTo(-4, 0); c.lineTo(-10, 13); c.closePath(); c.fill(); c.stroke();
    c.restore();
  });
}

/* ---------------- Sætningssmedjen ---------------- */
const SMEDJE = [
  {emne: "Den vildeste skoletur", ord: ["bussen", "fordi", "som", "regnen", "alle", "da"]},
  {emne: "Et mærkeligt fund på loftet", ord: ["kassen", "der", "hvis", "støvet", "min bror", "at"]},
  {emne: "Kampen i idrætshallen", ord: ["bolden", "selvom", "når", "træneren", "sidste minut", "som"]},
  {emne: "Strømmen går midt i timen", ord: ["lyset", "mens", "at", "læreren", "mobilen", "fordi"]},
  {emne: "En hemmelig besked", ord: ["sedlen", "som", "hvis", "skabet", "ingen", "da"]},
  {emne: "Frikvarter i sneen", ord: ["sneboldene", "når", "der", "gården", "pedellen", "selvom"]},
  {emne: "Den glemte madpakke", ord: ["madpakken", "fordi", "som", "køleskabet", "mor", "at"]},
  {emne: "Lejrskolen ved havet", ord: ["teltet", "mens", "hvis", "stormen", "lommelygten", "der"]}];
const normT = s => " " + String(s || "").toLowerCase().replace(/[^a-zæøåéü0-9 ]+/g, " ").replace(/\s+/g, " ") + " ";
const ordBrugt = (tekst, ord) => ord.filter(o => normT(tekst).includes(normT(o)));
const escH = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
/* farvet sætning (S = én sætning fra SAETNING.analyser; tekst = hele teksten): dele som spans, kommafejl som røde/gule markeringer */
function farv(tekst, S) {
  const marks = {};
  (S.kommaFejl || []).forEach(f => { if (f.slags === "overflødigt") return; (marks[f.pos] = marks[f.pos] || []).push(f.sikker ? "fejl" : "spm"); });
  const overfl = new Map((S.kommaFejl || []).filter(f => f.slags === "overflødigt").map(f => [f.pos, f.sikker ? "fejl" : "spm"]));
  (S.spoergsmaal || []).filter(q => q.slags === "punktum-mulighed").forEach(q => overfl.set(q.pos, "spm"));
  let h = "";
  for (let i = S.start; i <= S.slut; i++) {
    if (marks[i]) marks[i].forEach(k => h += '<b class="mark ' + k + '">,</b>');
    if (i === S.slut) break;
    const d = (S.dele || []).find(x => x.start === i);
    if (d) h += '<span class="del ' + escH(d.type) + '">';
    const ch = tekst[i];
    h += overfl.has(i) ? '<b class="mark ' + overfl.get(i) + '">' + escH(ch) + "</b>" : escH(ch);
    if ((S.dele || []).some(x => x.slut === i + 1)) h += "</span>";
  }
  return h;
}
const SMEDJE_PT = 10;   /* holdets point = 10 × sætningsretterens konstruktionspoint (1/2/3/5/8) for holdets bedste sætning */

const API = {W, H, PR, FART, R_SEDDEL, R_KISTE, R_DOER, R_SMEDJE, POS_MIN_MS, POS_BUDGET, VAERT_BUDGET, VAERT_SPAND, STI_MAKS, TRAF_LOFT, FARVER, lag, kollider, start, skridt, naer, vedDoer, vedSmedje,
  sti, pak, udpak, posInterval, vaertInterval, tegn, SMEDJE, ordBrugt, farv, SMEDJE_PT};
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.GULV = API;
})(typeof window !== "undefined" ? window : this);
