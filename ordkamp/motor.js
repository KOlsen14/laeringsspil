/* Ordkamp – spilmotor (regler, point, ordbog, computerspiller).
   Bruges af index.html i browseren og af node-testene i udvikling/ordkamp/.
   Ordbogen er en DAWG (ord.dawg): Uint32-kanter. bit 0-4 bogstav, bit 5 = ord slutter her,
   bit 6 = sidste kant i noden, bit 7-31 = indeks for barnets første kant (0 = ingen børn). Roden starter i indeks 1. */
(function (root) {
  "use strict";
  const A = "abcdefghijklmnopqrstuvwxyzæøå";
  const IX = {}; for (let i = 0; i < A.length; i++) IX[A[i]] = i;
  const N = 15, RACK = 7, BINGO = 50, MIDT = 7 * N + 7;
  const TUR_MS = 60000, HURTIG_MS = 30000, HURTIG_POINT = 5;   /* tid pr. træk, grænse for og størrelse på hurtigbonus */

  /* Dansk Scrabble-sæt (101 brikker, 2025-udgaven med W). "?" = blank. */
  const SAET = {
    e: [9, 1], a: [7, 1], n: [6, 1], r: [6, 1],
    d: [5, 2], l: [5, 2], o: [5, 2], s: [5, 2], t: [5, 2],
    b: [4, 3], i: [4, 3], k: [4, 3], f: [3, 3], g: [3, 3], m: [3, 3], u: [3, 3], v: [3, 3],
    h: [2, 4], j: [2, 4], p: [2, 4], y: [2, 4], "æ": [2, 4], "ø": [2, 4], "å": [2, 4],
    c: [2, 8], w: [1, 8], x: [1, 8], z: [1, 8],
    "?": [2, 0]
  };
  const VAERDI = {}; for (const k in SAET) VAERDI[k] = SAET[k][1];
  VAERDI.q = 0; // q findes kun som blank

  /* Felter (standard Scrabble-plade): 'TO' = 3x ord, 'DO' = 2x ord, 'TB' = 3x bogstav, 'DB' = 2x bogstav */
  const FELT = new Array(N * N).fill("");
  function saet(type, liste) { for (const [r, c] of liste) FELT[r * N + c] = type; }
  saet("TO", [[0, 0], [0, 7], [0, 14], [7, 0], [7, 14], [14, 0], [14, 7], [14, 14]]);
  const dob = []; for (let i = 1; i <= 4; i++) dob.push([i, i], [i, 14 - i], [14 - i, i], [14 - i, 14 - i]);
  dob.push([7, 7]); saet("DO", dob);
  saet("TB", [[1, 5], [1, 9], [5, 1], [5, 5], [5, 9], [5, 13], [9, 1], [9, 5], [9, 9], [9, 13], [13, 5], [13, 9]]);
  saet("DB", [[0, 3], [0, 11], [2, 6], [2, 8], [3, 0], [3, 7], [3, 14], [6, 2], [6, 6], [6, 8], [6, 12], [7, 3], [7, 11],
    [8, 2], [8, 6], [8, 8], [8, 12], [11, 0], [11, 7], [11, 14], [12, 6], [12, 8], [14, 3], [14, 11]]);

  /* ---------- Ordbog ---------- */
  function Ordbog(u32) { this.E = u32; }
  Ordbog.prototype.kant = function (node, li) {
    if (!node) return -1;
    const E = this.E;
    for (let i = node; ; i++) { const v = E[i]; if ((v & 31) === li) return i; if (v & 64) return -1; }
  };
  Ordbog.prototype.erOrd = function (ord) {
    if (!ord || ord.length < 2) return false;
    let node = 1, v = 0;
    for (let k = 0; k < ord.length; k++) {
      const li = IX[ord[k]]; if (li === undefined) return false;
      const e = this.kant(node, li); if (e < 0) return false;
      v = this.E[e]; node = v >>> 7;
    }
    return (v & 32) !== 0;
  };

  /* ---------- Tilfældighed med frø (så online-spil og tests kan gentages) ---------- */
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function nyPose(rand) {
    const p = []; for (const k in SAET) for (let i = 0; i < SAET[k][0]; i++) p.push(k);
    for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    return p;
  }

  /* ---------- Validering og point ----------
     plade: array[225] af null eller {l:'a', b:true/false}
     laegning: [{r,c,l,b}] – l er bogstavet (også for blank), b = blank */
  function tjekTraek(plade, laegning, ordbog) {
    if (!Array.isArray(laegning) || !laegning.length) return { ok: false, fejl: "Læg mindst én brik." };
    if (laegning.length > RACK || laegning.some(p => !p || !Number.isInteger(p.r) || !Number.isInteger(p.c) || typeof p.l !== "string")) return { ok: false, fejl: "Ugyldigt træk." };
    const set = new Set();
    for (const p of laegning) {
      if (p.r < 0 || p.r >= N || p.c < 0 || p.c >= N) return { ok: false, fejl: "Brikken ligger uden for pladen." };
      const i = p.r * N + p.c;
      if (plade[i]) return { ok: false, fejl: "Feltet er optaget." };
      if (set.has(i)) return { ok: false, fejl: "To brikker på samme felt." };
      if (IX[p.l] === undefined) return { ok: false, fejl: "Ukendt bogstav." };
      set.add(i);
    }
    const rk = new Set(laegning.map(p => p.r)), ck = new Set(laegning.map(p => p.c));
    if (rk.size > 1 && ck.size > 1) return { ok: false, fejl: "Brikkerne skal ligge på én række eller i én kolonne." };
    const tom = plade.every(x => !x);
    const ny = new Map(); for (const p of laegning) ny.set(p.r * N + p.c, p);
    const at = (r, c) => (r < 0 || r >= N || c < 0 || c >= N) ? null : (ny.get(r * N + c) || plade[r * N + c]);
    // retning
    let dr, dc;
    if (laegning.length > 1) { if (rk.size === 1) { dr = 0; dc = 1; } else { dr = 1; dc = 0; } }
    else {
      const p = laegning[0];
      if (at(p.r, p.c - 1) || at(p.r, p.c + 1)) { dr = 0; dc = 1; } else { dr = 1; dc = 0; }
    }
    // sammenhæng langs linjen
    const pos = laegning.map(p => dr ? p.r : p.c), fast = dr ? laegning[0].c : laegning[0].r;
    const lo = Math.min(...pos), hi = Math.max(...pos);
    for (let k = lo; k <= hi; k++) {
      const r = dr ? k : fast, c = dr ? fast : k;
      if (!at(r, c)) return { ok: false, fejl: "Der må ikke være huller i ordet." };
    }
    if (tom) {
      if (!set.has(MIDT)) return { ok: false, fejl: "Første ord skal dække stjernen i midten." };
      if (laegning.length < 2) return { ok: false, fejl: "Et ord skal have mindst to bogstaver." };
    } else {
      let rorer = false;
      for (const p of laegning) {
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const r = p.r + a, c = p.c + b;
          if (r >= 0 && r < N && c >= 0 && c < N && plade[r * N + c]) rorer = true;
        }
      }
      if (!rorer) return { ok: false, fejl: "Ordet skal hænge sammen med brikkerne på pladen." };
    }
    // find ord
    function ordFra(r, c, a, b) {
      while (at(r - a, c - b)) { r -= a; c -= b; }
      const felter = [];
      while (at(r, c)) { felter.push([r, c]); r += a; c += b; }
      return felter;
    }
    const ord = [];
    const hoved = ordFra(laegning[0].r, laegning[0].c, dr, dc);
    if (hoved.length >= 2) ord.push(hoved);
    for (const p of laegning) {
      const f = ordFra(p.r, p.c, dc, dr);
      if (f.length >= 2) ord.push(f);
    }
    if (!ord.length) return { ok: false, fejl: "Et ord skal have mindst to bogstaver." };
    const res = []; let sum = 0; const ugyldige = [];
    for (const f of ord) {
      let w = "", s = 0, gange = 1;
      for (const [r, c] of f) {
        const t = at(r, c), i = r * N + c; w += t.l;
        let v = t.b ? 0 : VAERDI[t.l];
        if (ny.has(i)) {
          const ft = FELT[i];
          if (ft === "DB") v *= 2; else if (ft === "TB") v *= 3;
          else if (ft === "DO") gange *= 2; else if (ft === "TO") gange *= 3;
        }
        s += v;
      }
      s *= gange; sum += s;
      res.push({ ord: w, point: s, felter: f });
      if (!ordbog.erOrd(w)) ugyldige.push(w.toUpperCase());
    }
    const bingo = laegning.length === RACK;
    if (bingo) sum += BINGO;
    if (ugyldige.length) return { ok: false, fejl: (ugyldige.length > 1 ? "Disse ord findes ikke i ordlisten: " : "Ordet findes ikke i ordlisten: ") + ugyldige.join(", "), ord: res, point: sum, ugyldige };
    return { ok: true, ord: res, point: sum, bingo };
  }

  /* ---------- Trækgenerator (Appel & Jacobson) ---------- */
  const ALLE = (1 << 29) - 1;
  function alleTraek(plade, bakke, ordbog, opt) {
    opt = opt || {};
    const maxLen = opt.maxLaengde || 15;
    const E = ordbog.E;
    const cnt = new Array(30).fill(0);
    for (const t of bakke) { if (t === "?") cnt[29]++; else cnt[IX[t]]++; }
    const ud = []; const set = new Set();
    const tom = plade.every(x => !x);
    for (let dir = 0; dir < 2; dir++) {
      const at = dir ? (i, j) => plade[j * N + i] : (i, j) => plade[i * N + j];
      for (let i = 0; i < N; i++) {
        // krydstjek for linje i
        const kryds = new Array(N).fill(ALLE);
        const anker = new Array(N).fill(false);
        for (let j = 0; j < N; j++) {
          if (at(i, j)) continue;
          const op = i > 0 && at(i - 1, j), ned = i < N - 1 && at(i + 1, j);
          if (op || ned) {
            let pre = "", k = i - 1; while (k >= 0 && at(k, j)) { pre = at(k, j).l + pre; k--; }
            let suf = ""; k = i + 1; while (k < N && at(k, j)) { suf += at(k, j).l; k++; }
            let m = 0; for (let li = 0; li < 29; li++) if (ordbog.erOrd(pre + A[li] + suf)) m |= 1 << li;
            kryds[j] = m;
          }
          if (tom) anker[j] = (dir === 0 && i === 7 && j === 7);
          else anker[j] = !!(op || ned || (j > 0 && at(i, j - 1)) || (j < N - 1 && at(i, j + 1)));
        }
        const laegning = []; // {j,l,b}
        const gem = (slutJ) => {
          if (!laegning.length) return;
          const lst = laegning.map(p => dir ? { r: p.j, c: i, l: p.l, b: p.b } : { r: i, c: p.j, l: p.l, b: p.b });
          const key = lst.map(p => p.r * N + p.c + p.l + (p.b ? "?" : "")).sort().join(",");
          if (set.has(key)) return; set.add(key);
          ud.push(lst);
        };
        const hoejre = (node, j, term, anJ, len) => {
          if (j >= N || !at(i, j)) {
            if (term && j > anJ) gem(j);
            if (j >= N || !node || len >= maxLen) return;
            const m = kryds[j];
            for (let e = node; ; e++) {
              const v = E[e], li = v & 31;
              if (m & (1 << li)) {
                if (cnt[li]) { cnt[li]--; laegning.push({ j, l: A[li], b: false }); hoejre(v >>> 7, j + 1, (v & 32) !== 0, anJ, len + 1); laegning.pop(); cnt[li]++; }
                if (cnt[29]) { cnt[29]--; laegning.push({ j, l: A[li], b: true }); hoejre(v >>> 7, j + 1, (v & 32) !== 0, anJ, len + 1); laegning.pop(); cnt[29]++; }
              }
              if (v & 64) break;
            }
          } else {
            const e = ordbog.kant(node, IX[at(i, j).l]);
            if (e < 0) return;
            const v = E[e]; hoejre(v >>> 7, j + 1, (v & 32) !== 0, anJ, len + 1);
          }
        };
        const venstre = (node, anJ, graense, vl) => {
          // vl = venstre del som bogstaver (lagt fra anJ-vl.length)
          for (let k = 0; k < vl.length; k++) laegning.push({ j: anJ - vl.length + k, l: vl[k].l, b: vl[k].b });
          hoejre(node, anJ, false, anJ, vl.length);
          laegning.length -= vl.length;
          if (graense <= 0 || !node) return;
          for (let e = node; ; e++) {
            const v = E[e], li = v & 31;
            if (cnt[li]) { cnt[li]--; vl.push({ l: A[li], b: false }); venstre(v >>> 7, anJ, graense - 1, vl); vl.pop(); cnt[li]++; }
            if (cnt[29]) { cnt[29]--; vl.push({ l: A[li], b: true }); venstre(v >>> 7, anJ, graense - 1, vl); vl.pop(); cnt[29]++; }
            if (v & 64) break;
          }
        };
        for (let j = 0; j < N; j++) {
          if (!anker[j]) continue;
          if (j > 0 && at(i, j - 1)) {
            let k = j - 1; while (k > 0 && at(i, k - 1)) k--;
            let node = 1, ok = true;
            for (let q = k; q < j; q++) { const e = ordbog.kant(node, IX[at(i, q).l]); if (e < 0) { ok = false; break; } node = E[e] >>> 7; }
            if (ok && node) hoejre(node, j, false, j, j - k);
          } else {
            let g = 0, k = j - 1;
            while (k >= 0 && !at(i, k) && !anker[k]) { g++; k--; }
            venstre(1, j, Math.min(g, RACK - 1), []);
          }
        }
      }
    }
    return ud;
  }

  /* Computerens valg. niveau: 1 = let, 2 = mellem, 3 = svær */
  const UNDGAA = new Set(["neger", "negre", "negrene", "negeren", "luder", "ludere", "fisse", "fissen", "pik", "pikken", "kneppe", "knepper", "kneppet", "perker", "perkere", "luderen", "bøsserøv", "mongol", "spasser", "spassere"]);
  /* alm = Ordbog med almindelige ord (frekvensliste). Let: kun almindelige ord. Mellem: helst almindelige. */
  function computerTraek(plade, bakke, ordbog, niveau, rand, alm) {
    rand = rand || Math.random;
    const raa = alleTraek(plade, bakke, ordbog, { maxLaengde: niveau === 1 ? 6 : 15 });
    const kand = [];
    for (const l of raa) {
      const t = tjekTraek(plade, l, ordbog);
      if (!t.ok) continue;
      if (t.ord.some(o => UNDGAA.has(o.ord))) continue;
      const blanke = l.filter(p => p.b).length;
      const kendt = !alm || t.ord.every(o => alm.erOrd(o.ord));
      kand.push({ laegning: l, point: t.point, ord: t.ord, kendt, vaerdi: niveau >= 4 ? t.point : t.point - (t.bingo ? 0 : blanke * (niveau === 3 ? 10 : 6)) });
    }
    if (niveau <= 2 && alm) { const k = kand.filter(x => x.kendt); if (k.length || niveau === 1) { kand.length = 0; kand.push(...k); } }
    if (!kand.length) return null;
    kand.sort((a, b) => b.vaerdi - a.vaerdi);
    if (niveau >= 3) return kand[0];
    // let og mellem: vælg et træk et stykke nede på listen
    const fra = niveau === 2 ? 0.05 : 0.30, til = niveau === 2 ? 0.25 : 0.65;
    const a = Math.floor(kand.length * fra), b = Math.max(a + 1, Math.floor(kand.length * til));
    return kand[a + Math.floor(rand() * (b - a))];
  }

  /* ---------- Spiltilstand ---------- */
  function nytSpil(navne, seed) {
    const rand = rng(seed || (Date.now() & 0xffffffff));
    const pose = nyPose(rand);
    const spillere = navne.map(n => ({ navn: n, point: 0, bakke: pose.splice(0, RACK) }));
    return { plade: new Array(N * N).fill(null), pose, spillere, tur: 0, nul: 0, log: [], slut: false, seed: seed || 0, traekNr: 0 };
  }
  function fyldOp(s, p) { while (p.bakke.length < RACK && s.pose.length) p.bakke.push(s.pose.pop()); }
  function fjernFraBakke(bakke, laegning) {
    const b = bakke.slice();
    for (const p of laegning) {
      const k = p.b ? "?" : p.l; const i = b.indexOf(k);
      if (i < 0) return null; b.splice(i, 1);
    }
    return b;
  }
  /* udfoer: {type:'laeg', laegning} | {type:'byt', brikker:[...]} | {type:'pas'} → {ok, fejl, ...} og opdaterer s.
     opt.brugt = ms brugt på trækket (giver hurtigbonus ved et ord under 30 sek.; udelades for computeren), opt.tid = tiden løb ud */
  function udfoer(s, traek, ordbog, opt) {
    if (s.slut) return { ok: false, fejl: "Spillet er slut." };
    const p = s.spillere[s.tur];
    let info;
    if (traek.type === "laeg") {
      const rest = fjernFraBakke(p.bakke, traek.laegning);
      if (!rest) return { ok: false, fejl: "Du har ikke de brikker." };
      const t = tjekTraek(s.plade, traek.laegning, ordbog);
      if (!t.ok) return t;
      for (const q of traek.laegning) s.plade[q.r * N + q.c] = { l: q.l, b: !!q.b };
      const hurtig = opt && typeof opt.brugt === "number" && opt.brugt >= 0 && opt.brugt < HURTIG_MS ? HURTIG_POINT : 0;
      p.bakke = rest; p.point += t.point + hurtig; fyldOp(s, p); s.nul = t.point > 0 ? 0 : s.nul + 1;
      info = { type: "laeg", spiller: s.tur, ord: t.ord.map(o => ({ ord: o.ord, point: o.point })), point: t.point, bingo: t.bingo, felter: traek.laegning.map(q => q.r * N + q.c) };
      if (hurtig) info.hurtig = hurtig;
    } else if (traek.type === "byt") {
      if (s.pose.length < RACK) return { ok: false, fejl: "Du kan kun bytte, når der er mindst 7 brikker i posen." };
      if (!traek.brikker || !traek.brikker.length) return { ok: false, fejl: "Vælg de brikker, du vil bytte." };
      const b = p.bakke.slice();
      if (!Array.isArray(traek.brikker) || traek.brikker.length > RACK) return { ok: false, fejl: "Ugyldigt bytte." };
      for (const k of traek.brikker) { const i = b.indexOf(k); if (i < 0) return { ok: false, fejl: "Du har ikke de brikker." }; b.splice(i, 1); }
      const nye = s.pose.splice(s.pose.length - traek.brikker.length, traek.brikker.length);
      // læg de gamle tilbage og bland posen deterministisk
      s.pose.push(...traek.brikker);
      const rand = rng((s.seed + 7919 * (s.traekNr + 1)) >>> 0);
      for (let i = s.pose.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [s.pose[i], s.pose[j]] = [s.pose[j], s.pose[i]]; }
      p.bakke = b.concat(nye); s.nul++;
      info = { type: "byt", spiller: s.tur, antal: traek.brikker.length };
    } else {
      s.nul++; info = { type: "pas", spiller: s.tur };
    }
    if (opt && opt.tid) info.tid = true;
    s.log.push(info); s.traekNr++;
    // slut?
    if (traek.type === "laeg" && !p.bakke.length && !s.pose.length) slutSpil(s, s.tur);
    else if (s.nul >= 3 * s.spillere.length) slutSpil(s, -1);   /* tre runder i træk uden point (6 ture ved to spillere) – som i Scrabble */
    else s.tur = (s.tur + 1) % s.spillere.length;
    return { ok: true, info };
  }
  /* brikker spilleren ikke kan se = hele sættet minus pladen minus egen bakke */
  function usete(s, hvem) {
    const t = {}; for (const k in SAET) t[k] = SAET[k][0];
    for (const x of s.plade) if (x) t[x.b ? "?" : x.l]--;
    for (const k of s.spillere[hvem].bakke) t[k]--;
    return t;
  }
  function bakkeVaerdi(b) { return b.reduce((s, k) => s + (VAERDI[k] || 0), 0); }
  function slutSpil(s, udgik) {
    let bonus = 0;
    s.slutOpg = s.spillere.map((p, i) => {
      const v = bakkeVaerdi(p.bakke);
      if (i !== udgik) { p.point -= v; bonus += v; }
      return { navn: p.navn, minus: i !== udgik ? v : 0 };
    });
    if (udgik >= 0) { s.spillere[udgik].point += bonus; s.slutOpg[udgik].plus = bonus; }
    s.slut = true;
  }

  const API = { A, IX, N, RACK, BINGO, TUR_MS, HURTIG_MS, HURTIG_POINT, MIDT, SAET, VAERDI, FELT, Ordbog, rng, nyPose, tjekTraek, alleTraek, computerTraek, nytSpil, udfoer, fyldOp, bakkeVaerdi, usete };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Ordkamp = API;
})(typeof self !== "undefined" ? self : this);
