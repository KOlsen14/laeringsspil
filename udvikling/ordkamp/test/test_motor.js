// node udvikling/ordkamp/test/test_motor.js  – tester regler, point og computerspiller mod den rigtige ordbog
const fs = require("fs"), path = require("path");
const O = require("../../../ordkamp/motor.js");
const buf = fs.readFileSync(path.join(__dirname, "../../../ordkamp/ord.dawg"));
const ob = new O.Ordbog(new Uint32Array(buf.buffer, buf.byteOffset, buf.length / 4));
const b2 = fs.readFileSync(path.join(__dirname, "../../../ordkamp/almindelige.dawg"));
const alm = new O.Ordbog(new Uint32Array(b2.buffer, b2.byteOffset, b2.length / 4));
let fejl = 0; const ok = (b, m) => { if (!b) { fejl++; console.log("FEJL:", m); } };
const N = O.N;
// 1. ordbog
for (const w of ["hus", "huset", "husene", "kat", "katte", "smukkest", "løber", "æble", "ø", "å", "xylofon", "zebra"]) ok(ob.erOrd(w) === !["ø", "å"].includes(w), "erOrd " + w);
for (const w of ["kta", "new", "happy", "laissez", "tv", "abcd", "tv", "bh", "", "a"]) ok(!ob.erOrd(w), "ikke ord " + w);
// 2. sæt
const alle = O.nyPose(O.rng(1)); ok(alle.length === 101, "101 brikker"); ok(alle.filter(x => x === "?").length === 2, "2 blanke");
// 3. regler og point
const tom = () => new Array(N * N).fill(null);
let p = tom();
let t = O.tjekTraek(p, [{ r: 7, c: 6, l: "k" }, { r: 7, c: 7, l: "a" }, { r: 7, c: 8, l: "t" }], ob);
ok(t.ok && t.point === (3 + 1 + 2) * 2, "KAT over midten = 12, fik " + t.point);
ok(!O.tjekTraek(p, [{ r: 0, c: 0, l: "k" }, { r: 0, c: 1, l: "a" }, { r: 0, c: 2, l: "t" }], ob).ok, "første ord skal dække midten");
ok(!O.tjekTraek(p, [{ r: 7, c: 7, l: "a" }], ob).ok, "et bogstav alene");
ok(!O.tjekTraek(p, [{ r: 7, c: 6, l: "k" }, { r: 7, c: 8, l: "t" }, { r: 7, c: 7, l: "x" }], ob).ok, "KXT ugyldigt");
ok(!O.tjekTraek(p, [{ r: 7, c: 6, l: "k" }, { r: 8, c: 7, l: "a" }], ob).ok, "skæv lægning");
ok(!O.tjekTraek(p, [{ r: 7, c: 5, l: "k" }, { r: 7, c: 7, l: "a" }, { r: 7, c: 8, l: "t" }], ob).ok, "hul");
p[7 * N + 6] = { l: "k" }; p[7 * N + 7] = { l: "a" }; p[7 * N + 8] = { l: "t" };
t = O.tjekTraek(p, [{ r: 7, c: 9, l: "t" }, { r: 7, c: 10, l: "e" }], ob);
ok(t.ok && t.point === 3 + 1 + 2 + 2 + 1, "KATTE = 9, fik " + t.point);
t = O.tjekTraek(p, [{ r: 8, c: 6, l: "o" }, { r: 9, c: 6, l: "r" }, { r: 10, c: 6, l: "t" }], ob);
ok(t.ok && t.point === 3 + 2 * 2 + 1 + 2, "KORT lodret med DB på 8,6 = 10, fik " + t.point);
ok(!O.tjekTraek(p, [{ r: 0, c: 0, l: "o" }, { r: 0, c: 1, l: "g" }], ob).ok, "skal hænge sammen");
t = O.tjekTraek(p, [{ r: 8, c: 7, l: "f", b: true }], ob); // A over F? 'af' lodret
ok(t.ok && t.point === 1, "AF med blank F = 1, fik " + JSON.stringify(t));
// bingo
p = tom(); t = O.tjekTraek(p, "skolens".split("").map((l, k) => ({ r: 7, c: 4 + k, l })), ob);
ok(t.ok && t.bingo && t.point === (2 + 3 + 2 + 2 + 1 + 1 + 2) * 2 + 50, "SKOLENS bingo, fik " + t.point);
// 4. generator: alle gyldige 1- og 2-brikstræk skal findes
function brute(plade, bakke) {
  const res = new Set(), tomme = []; for (let i = 0; i < N * N; i++) if (!plade[i]) tomme.push(i);
  const b = [...new Set(bakke)].filter(x => x !== "?");
  const add = l => { const t = O.tjekTraek(plade, l, ob); if (t.ok) res.add(l.map(q => q.r * N + q.c + q.l).sort().join(",")); };
  for (const i of tomme) for (const x of b) add([{ r: Math.floor(i / N), c: i % N, l: x }]);
  for (const i of tomme) for (const j of tomme) if (j > i && (Math.floor(i / N) === Math.floor(j / N) || i % N === j % N) && Math.abs(Math.floor(i / N) - Math.floor(j / N)) + Math.abs(i % N - j % N) <= 3)
    for (const x of b) for (const y of b) { if (x === y && bakke.filter(z => z === x).length < 2) continue; add([{ r: Math.floor(i / N), c: i % N, l: x }, { r: Math.floor(j / N), c: j % N, l: y }]); }
  return res;
}
// 4b. hurtigbonus og tid
{
  const spil = () => { const s = O.nytSpil(["A", "B"], 7); s.spillere[0].bakke = ["k", "a", "t", "e", "n", "r", "s"]; return s; };
  const kat = { type: "laeg", laegning: [{ r: 7, c: 6, l: "k" }, { r: 7, c: 7, l: "a" }, { r: 7, c: 8, l: "t" }] };
  for (const [opt, forv] of [[{ brugt: 0 }, 17], [{ brugt: 29999 }, 17], [{ brugt: 30000 }, 12], [{ brugt: 60000, tid: true }, 12], [undefined, 12], [{ brugt: "1" }, 12], [{ brugt: -5 }, 12], [{ brugt: NaN }, 12]]) {
    const s = spil(), r = O.udfoer(s, kat, ob, opt);
    ok(r.ok && s.spillere[0].point === forv && r.info.point === 12 && (r.info.hurtig || 0) === forv - 12, "hurtigbonus " + JSON.stringify(opt) + " gav " + s.spillere[0].point);
  }
  let s = spil(); O.udfoer(s, { type: "pas" }, ob, { brugt: 100 }); ok(s.spillere[0].point === 0, "pas giver ingen bonus");
  s = spil(); O.udfoer(s, { type: "byt", brikker: ["k"] }, ob, { brugt: 100 }); ok(s.spillere[0].point === 0, "byt giver ingen bonus");
  s = spil(); O.udfoer(s, Object.assign({ hurtig: 5, brugt: 1 }, kat), ob); ok(s.spillere[0].point === 12, "trækket selv kan ikke give sig bonus");
}
// 5. selvspil
const T0 = Date.now(); let traek = 0, maxMs = 0, bingoer = 0, spil = 0;
for (let g = 1; g <= 6; g++) {
  const s = O.nytSpil(["A", "B"], 1000 + g); spil++;
  let guard = 0;
  while (!s.slut && guard++ < 200) {
    const sp = s.spillere[s.tur];
    const t0 = Date.now();
    const valg = O.computerTraek(s.plade, sp.bakke, ob, [3, 2, 1][(g + s.tur) % 3], O.rng(g * 99 + guard), alm);
    maxMs = Math.max(maxMs, Date.now() - t0);
    if (g === 2 && guard % 6 === 3) {
      const gen = new Set(O.alleTraek(s.plade, sp.bakke, ob).filter(l => l.length <= 2).map(l => l.map(q => q.r * N + q.c + q.l).sort().join(",")));
      for (const k of brute(s.plade, sp.bakke)) ok(gen.has(k), "generator mangler " + k);
    }
    let r;
    if (valg) { r = O.udfoer(s, { type: "laeg", laegning: valg.laegning }, ob); ok(r.ok, "AI-træk afvist " + (r.fejl || "")); if (r.info && r.info.bingo) bingoer++; }
    else if (s.pose.length >= 7) r = O.udfoer(s, { type: "byt", brikker: sp.bakke.slice(0, 3) }, ob);
    else r = O.udfoer(s, { type: "pas" }, ob);
    traek++;
    // bevarelse af brikker
    const alt = s.pose.concat(...s.spillere.map(x => x.bakke), s.plade.filter(Boolean).map(x => x.b ? "?" : x.l)).sort().join("");
    ok(alt === O.nyPose(O.rng(5)).sort().join(""), "brikker bevaret");
  }
  ok(s.slut, "spil slutter");
  // point = sum af træk + slutopgørelse
  s.spillere.forEach((x, i) => {
    const sum = s.log.filter(l => l.type === "laeg" && l.spiller === i).reduce((a, l) => a + l.point, 0) - (s.slutOpg[i].minus || 0) + (s.slutOpg[i].plus || 0);
    ok(sum === x.point, "pointsum spiller " + i);
  });
  console.log(`spil ${g}: ${s.spillere.map(x => x.navn + " " + x.point).join(" – ")}, ${s.log.length} træk, niveau ${[3, 2, 1][g % 3]}/${[3, 2, 1][(g + 1) % 3]}, ord: ${s.log.filter(l => l.type === "laeg").slice(0, 8).map(l => l.ord[0].ord).join(" ")}`);
}
console.log(`${traek} træk på ${((Date.now() - T0) / 1000).toFixed(1)} s, langsomste computertræk ${maxMs} ms, bingoer ${bingoer}`);
console.log(fejl ? fejl + " FEJL" : "ALT OK");
process.exit(fejl ? 1 : 0);
