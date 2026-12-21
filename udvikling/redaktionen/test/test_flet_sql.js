/* Sammenligner mockens fletning (mock_supabase.js) med den rigtige SQL (sql/v3_flet_fremskridt.sql) i en LOKAL Postgres.
   Kør:  RV_PSQL="psql -h /tmp/pg -p 5432 -U postgres -d t" node test/test_flet_sql.js
   Databasen skal have tabellerne students/student_sessions (se nedenfor) – skriptet opretter dem i en transaktion, der rulles tilbage.
   Uden RV_PSQL springes testen over (exit 0). Rør ALDRIG den rigtige database med dette skript. */
const path = require("path"), fs = require("fs"), {execSync} = require("child_process");
const {fletFremskridt} = require("./mock_supabase.js");
if (!process.env.RV_PSQL) { console.log("test_flet_sql: RV_PSQL ikke sat – springes over"); process.exit(0); }
if (/supabase\.co|pooler/.test(process.env.RV_PSQL)) { console.log("Nægter at køre mod Supabase"); process.exit(1); }

let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ri = n => Math.floor(r() * n), p = x => r() < x;
const pick = a => a[ri(a.length)];
function kv() {
  const k = {};
  if (p(.7)) k.ank = p(.8); if (p(.6)) { k.fundet = {}; for (const s of ["S1", "S2", "S3", "S4"]) if (p(.5)) k.fundet[s] = true; }
  if (p(.5)) { k.forkert = {}; for (const s of ["S1", "S2"]) if (p(.5)) k.forkert[s] = ri(4); }
  if (p(.4)) k.set = {a: p(.5)}; if (p(.7)) k.st = ri(4); if (p(.5)) k.valg = [ri(3), ri(3)];
  for (const b of ["stDone", "dt", "sm", "smSprang"]) if (p(.5)) k[b] = p(.5);
  if (p(.4)) k.smN = ri(7); if (p(.4)) k.smBest = ri(5); if (p(.5)) k.smT = Array.from({length: ri(8)}, () => ri(15) - 7);
  if (p(.1)) k.ekstra = "x";
  return k;
}
function stilling() {
  const o = {};
  if (p(.9)) o.coins = ri(400); if (p(.6)) o.stars = {R1: ri(4), R2: ri(4)}; if (p(.5)) o.lvl = {R1: 1 + ri(3)}; if (p(.4)) o.hist = {R1: [1, 0, 1]};
  if (p(.5)) o.kl = pick([7, 8]); if (p(.5)) o.look = {cap: pick(["blaa", "roed"])}; if (p(.6)) o.owned = ["blaa", "ingen", "hvid", "roed", "guld"].filter(() => p(.6));
  if (p(.5)) o.maerker = {[pick(["K1-Q1", "K2-Q2", "SM-K1"])]: {ic: "x", navn: "y"}};
  if (p(.9)) { o.story = {intro: p(.7), slut: p(.1), kap: p(.5) ? {k1: true} : {}, spor: p(.5) ? {[pick(["a", "b"])]: true} : {}, laas: {}}; for (let i = 0; i < 5; i++) if (p(.4)) o.story.laas[i] = p(.85); }
  if (p(.9)) { o.by = {pos: p(.5) ? {x: ri(60), y: ri(40)} : null, k: {}, q: {}, lille: {}};
    for (const id of ["K1", "K2", "K3"]) if (p(.6)) o.by.k[id] = kv();
    for (const id of ["K1-Q1", "K1-Q2", "K2-Q1"]) if (p(.5)) o.by.q[id] = {s: pick(["tilbud", "aktiv", "klar", "done"]), hentet: p(.5) ? {0: true} : {}};
    if (p(.5)) o.by.lille = {[pick(["K1-B1", "K1-B2"])]: ri(1e6)}; if (p(.3)) o.by.mini = p(.5); }
  return o;
}
/* semantisk sammenligning (nøglerækkefølge og 3 vs 3.0 er ligegyldige) */
const norm = v => Array.isArray(v) ? v.map(norm) : v && typeof v === "object" ? Object.keys(v).sort().reduce((o, k) => (o[k] = norm(v[k]), o), {}) : v;
const N = 400, par = [];
for (let i = 0; i < N; i++) par.push([i % 25 === 0 ? null : stilling(), stilling()]);
/* særtilfælde fra REVIEW_V3_A t6: serveren har 321 mønter + 2 låse, klienten sender tom stilling */
const SRV = {coins: 321, story: {intro: true, kap: {}, spor: {}, laas: {0: true, 1: true}, slut: false}, by: {k: {K1: {ank: true, stDone: true, sm: true, dt: true}, K2: {ank: true, stDone: true, sm: true, dt: true}}, q: {}, lille: {}}};
const TOM = {coins: 0, stars: {}, lvl: {}, hist: {}, tips: 0, kl: 8, sound: true, story: {intro: true, kap: {}, spor: {}, laas: {}, slut: false}, by: {pos: null, k: {K1: {ank: true, fundet: {}, forkert: {}, set: {}, st: 0, valg: [], stDone: false, dt: false, sm: false}}, q: {}, lille: {}}};
par.push([SRV, TOM]);
/* køb i butikken på samme stade: færre mønter skal gemmes (ikke max) */
par.push([SRV, Object.assign(JSON.parse(JSON.stringify(SRV)), {coins: 200, owned: ["guld"]})]);

const tmp = fs.mkdtempSync("/tmp/rvflet-"), f = path.join(tmp, "t.sql");
const q = s => "'" + s.replace(/'/g, "''") + "'";
let sql = "\\set ON_ERROR_STOP 1\nbegin;\n" + fs.readFileSync(path.join(__dirname, "..", "sql", "v3_flet_fremskridt.sql"), "utf8").replace(/^begin;$/m, "").replace(/^commit;$/m, "") +
  "\ncreate temp table par(i int, g jsonb, n jsonb);\n" + par.map(([g, n], i) => "insert into par values (" + i + "," + (g ? q(JSON.stringify(g)) : "null") + "," + q(JSON.stringify(n)) + ");").join("\n") +
  "\n\\pset format unaligned\n\\pset tuples_only on\nselect i || chr(9) || public.rv_flet_fremskridt(g, n)::text from par order by i;\nrollback;\n";
fs.writeFileSync(f, sql);
const ud = execSync(process.env.RV_PSQL + " -X -q -f " + f, {encoding: "utf8", maxBuffer: 1 << 26});
let fejl = 0, ok = 0;
for (const line of ud.split("\n").filter(l => /^\d+\t/.test(l))) {
  const [i, js] = [+line.split("\t")[0], line.slice(line.indexOf("\t") + 1)];
  const sqlRes = norm(JSON.parse(js)), [g, n] = par[i], mock = norm(fletFremskridt(g && JSON.parse(JSON.stringify(g)), JSON.parse(JSON.stringify(n))));
  if (JSON.stringify(sqlRes) === JSON.stringify(mock)) ok++; else { fejl++; if (fejl <= 3) console.log("FORSKEL #" + i + "\n SQL:  " + JSON.stringify(sqlRes) + "\n mock: " + JSON.stringify(mock)); }
}
const t6 = JSON.parse(ud.split("\n").find(l => l.startsWith(N + "\t")).split("\t")[1]);
const koeb = JSON.parse(ud.split("\n").find(l => l.startsWith(N + 1 + "\t")).split("\t")[1]);
const chk = (c, m) => { if (c) { ok++; console.log("  ✓ " + m); } else { fejl++; console.log("  ✗ FEJL: " + m); } };
chk(t6.coins === 321 && t6.story.laas["0"] && t6.story.laas["1"] && t6.by.k.K2.stDone, "SQL: tom stilling (fejlet hentning) sletter ikke 321 mønter og 2 låse");
chk(koeb.coins === 200 && koeb.owned.includes("guld"), "SQL: køb på samme stade gemmer færre mønter (ingen mønter tilbage efter køb)");
chk(ok >= N + 2, "SQL og mock giver samme fletning på " + (N + 2) + " stillinger");
fs.rmSync(tmp, {recursive: true});
console.log((fejl ? fejl + " FEJL, " : "") + ok + " ok");
process.exit(fejl ? 1 : 0);
