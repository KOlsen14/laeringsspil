/* Doven elev uden forståelse: brute-forcer en holdtekst-del ud fra feedback (røde mærker + "mangler N"). UI-lovlige afleveringer (placed >= need). */
const R = "/tmp/revB/udvikling/redaktionen/";
const M = require(R + "motor.js"), fs = require("fs");
const bank = [].concat(...["A","B","C","D"].map(x => JSON.parse(fs.readFileSync(R + "bank/godkendt_" + x + ".json"))));
const ms = JSON.parse(fs.readFileSync(R + "bank/holdmissioner.json"));
const dele = []; ms.forEach(m => m.dele.forEach((d, k) => dele.push(Object.assign({id: m.id + "-D" + (k + 1), type: M.TYPE[d.bane]}, d))));
const NAVNE = M.names(bank.concat(dele));
const SAT_FORKERT = new Set(["ekstra", "forkert", "splejs", "stort-ekstra", "afsnit-ekstra"]), MANGLER = new Set(["mangler", "stort-mangler", "afsnit-mangler"]);
function fb(m, a) { const g = M.grade(m, a); if (g.ok) return {ok: true}; const placed = a.filter(x => !!x).length;
  const bad = g.res.map((r, i) => SAT_FORKERT.has(r) && !!a[i] ? i : -1).filter(i => i >= 0); const miss = g.res.filter(r => MANGLER.has(r)).length;
  const blind = bad.length * 2 > Math.max(1, placed); return {ok: false, marks: blind ? null : bad, miss, need: g.need}; }
function brute(m) {
  const klik = m.type === "klik", n = klik ? m.gaps.length : m.words.length;
  const click = i => klik ? m.gaps[i].click : m.type === "afsnit" ? m.gaps[i].click : true;
  const VAL = klik ? [",", ".", "?"] : [true];
  const ok = {}, tried = {}; let att = 0, batch = 4;
  const need = M.grade(m, M.blank(m)).need;
  while (att < 200) {
    att++;
    const a = M.blank(m); for (const i in ok) a[i] = ok[i];
    const guess = [];
    const cand = []; for (let i = 0; i < n; i++) if (click(i) && !(i in ok)) { const t = tried[i] || 0; if (t < VAL.length) cand.push(i); }
    for (const i of cand) { if (guess.length >= Math.max(batch, need)) break; a[i] = VAL[tried[i] || 0]; guess.push(i); }
    const f = fb(m, a);
    if (f.ok) return att;
    if (!f.marks) { batch = Math.max(1, batch >> 1); continue; }   /* blind: lær intet */
    const mk = new Set(f.marks);
    for (const i of guess) { if (mk.has(i)) { tried[i] = (tried[i] || 0) + 1; if (tried[i] >= VAL.length) ok[i] = klik ? "" : false; } else ok[i] = a[i]; }
    for (const i in ok) if (ok[i] && mk.has(+i)) delete ok[i];
    batch = Math.min(40, Object.values(ok).filter(Boolean).length + 2);
    if (!cand.length) return -1;
  }
  return -1;
}
const res = dele.map(d => { const m = M.parse(d, NAVNE); return [d.id, m.type, m.gaps ? m.gaps.filter(g => g.click).length : m.words.length, brute(m)]; });
res.forEach(r => console.log(r.join("\t")));
const a = res.map(r => r[3]).filter(x => x > 0).sort((x, y) => x - y);
console.log("forsøg median", a[a.length >> 1], "max", a[a.length - 1], "fejlede", res.filter(r => r[3] < 0).length, "/", res.length);
console.log("tid med 5 s pause fra 2. forkerte forsøg + 3 s klik/forsøg: median ca.", Math.round((a[a.length >> 1]) * 8), "sek.");
