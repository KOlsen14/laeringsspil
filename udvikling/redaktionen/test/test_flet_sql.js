/* Sammenligner mockens fletning (mock_supabase.js) med den rigtige SQL (sql/v3_flet_fremskridt.sql) i en LOKAL Postgres.
   Kør:  RV_PSQL="psql -h /tmp/pg -p 5432 -U postgres -d t" node test/test_flet_sql.js
   Skriptet opretter (i en transaktion, der rulles tilbage) tabellerne students(id uuid, fremskridt jsonb) og
   student_sessions(token uuid, student_id uuid, expires_at timestamptz), hvis de ikke findes, samt rollen anon.
   Uden RV_PSQL springes testen over (exit 0). Rør ALDRIG den rigtige database med dette skript. */
const path = require("path"), fs = require("fs"), {execSync} = require("child_process");
const {fletFremskridt, nyVinder} = require("./mock_supabase.js");
/* klientens flet() (spil_skabelon.html) skal vælge grundstilling med samme regel som mock/SQL (nyVinder) */
function klientNyVinder() {
  const src = fs.readFileSync(path.join(__dirname, "..", "spil_skabelon.html"), "utf8");
  const linje = re => { const m = src.match(re); if (!m) throw new Error("fandt ikke " + re); return m[0]; };
  return new Function(linje(/^const point = .*$/m) + "\n" + linje(/^const fremMaal = .*$/m) + "\n" + linje(/^const aktOf = .*$/m) + "\n" + linje(/^const nyVinder = .*$/m) + "\nreturn nyVinder;")();
}
if (/supabase\.co|pooler/.test(process.env.RV_PSQL || "")) { console.log("Nægter at køre mod Supabase"); process.exit(1); }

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
  if (p(.9)) o.coins = ri(400); if (p(.5)) o.akt = ri(3) * 50; if (p(.3)) o.tips = ri(3); if (p(.6)) o.stars = {R1: ri(4), R2: ri(4)}; if (p(.5)) o.lvl = {R1: 1 + ri(3)}; if (p(.4)) o.hist = {R1: [1, 0, 1]};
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
/* REVIEW_V3_RUNDE2 – tie-break. K = fælles stade (samme point i alle) */
const K = () => ({intro: true, kap: {}, spor: {}, laas: {0: true}, slut: false}), KB = () => ({pos: {x: 3, y: 4}, k: {K1: {ank: true, dt: true}}, q: {}, lille: {}});
const LOOK = {cap: "roed", glas: "sol", kop: "hvid"}, OWN = ["blaa", "ingen", "hvid", "roed", "sol"];
const SPEC = {
  /* r2a: 180 mønter fra øvehjørnet, 2 tips, nyt udseende; ny computer (hentning fejlet) når samme point med en frisk stilling */
  r2a: [{coins: 180, tips: 2, look: LOOK, owned: OWN, stars: {R1: 2}, lvl: {R1: 2}, hist: {R1: [1, 1]}, akt: 40, story: K(), by: KB()},
        {coins: 0, tips: 0, look: {cap: "blaa", glas: "ingen", kop: "hvid"}, owned: ["blaa", "ingen", "hvid"], stars: {}, lvl: {}, hist: {}, akt: 3, story: K(), by: KB()}],
  /* r2a-v2: samme, men uden akt (live v2-klient) – målet (stjerner+ejede+niveauer) afgør */
  r2a2: [{coins: 180, tips: 2, look: LOOK, owned: OWN, stars: {R1: 2}, lvl: {R1: 2}, hist: {R1: [1, 1]}, story: K(), by: KB()},
         {coins: 0, tips: 0, look: {cap: "blaa"}, owned: ["blaa", "ingen", "hvid"], stars: {}, lvl: {}, hist: {}, story: K(), by: KB()}],
  /* b5: fane 1 købte "guld" (300 → 100); en gammel fane med 300 mønter gemmer bagefter */
  b5: [{coins: 100, owned: OWN.concat("guld"), look: Object.assign({}, LOOK, {cap: "guld"}), stars: {R1: 2}, akt: 61, story: K(), by: KB()},
       {coins: 300, owned: OWN, look: LOOK, stars: {R1: 2}, akt: 60, story: K(), by: KB()}],
  /* b5 med v2 (uden akt): køb øger ejede ting, så den gamle fane taber */
  b5v2: [{coins: 100, owned: OWN.concat("guld"), stars: {R1: 2}, story: K(), by: KB()}, {coins: 300, owned: OWN, stars: {R1: 2}, story: K(), by: KB()}],
  /* normalt spil på samme stade skal gå igennem: køb, tip brugt, niveau ned, mønter tjent (v3 og v2) */
  koeb: [{coins: 300, owned: OWN, akt: 10, story: K(), by: KB()}, {coins: 100, owned: OWN.concat("guld"), akt: 11, story: K(), by: KB()}],
  tip: [{coins: 50, tips: 2, stars: {R1: 2}, akt: 10, story: K(), by: KB()}, {coins: 58, tips: 1, stars: {R1: 2}, akt: 12, story: K(), by: KB()}],
  ned: [{coins: 50, lvl: {R1: 2}, stars: {R1: 2}, akt: 10, story: K(), by: KB()}, {coins: 50, lvl: {R1: 1}, stars: {R1: 2}, akt: 11, story: K(), by: KB()}],
  tipv2: [{coins: 50, tips: 2, stars: {R1: 2}, story: K(), by: KB()}, {coins: 58, tips: 1, stars: {R1: 2}, story: K(), by: KB()}],
  nedv2: [{coins: 50, lvl: {R1: 2}, stars: {R1: 2}, story: K(), by: KB()}, {coins: 50, lvl: {R1: 1}, stars: {R1: 2}, story: K(), by: KB()}],
  /* en gammel fane, der er nået længere (flere point), vinder stadig grundstillingen */
  laengere: [{coins: 100, akt: 99, story: K(), by: KB()}, {coins: 20, akt: 5, story: Object.assign(K(), {laas: {0: true, 1: true}}), by: KB()}]
};
const SPI = {}; for (const [navn, gn] of Object.entries(SPEC)) { SPI[navn] = par.length; par.push(gn); }
{ const kv = klientNyVinder(); let kok = 0, kf = 0;
  for (const [g, n] of par) { if (!g) continue; if (kv(g, n) === nyVinder(g, n) && kv(n, g) === nyVinder(n, g)) kok++; else { kf++; if (kf <= 3) console.log("KLIENT-FORSKEL", JSON.stringify(g).slice(0, 200), JSON.stringify(n).slice(0, 200)); } }
  console.log((kf ? "  ✗ FEJL: " : "  ✓ ") + "klientens flet vælger grundstilling som mock/SQL på " + (kok + kf) + " par" + (kf ? " (" + kf + " forskelle)" : ""));
  if (kf) process.exit(1);
  if (!process.env.RV_PSQL) { console.log("test_flet_sql: RV_PSQL ikke sat – SQL-delen springes over"); process.exit(0); } }

const tmp = fs.mkdtempSync("/tmp/rvflet-"), f = path.join(tmp, "t.sql");
const q = s => "'" + s.replace(/'/g, "''") + "'";
let sql = "\\set ON_ERROR_STOP 1\nbegin;\n" + fs.readFileSync(path.join(__dirname, "..", "sql", "v3_flet_fremskridt.sql"), "utf8").replace(/^begin;$/m, "").replace(/^commit;$/m, "") +
  "\ncreate temp table par(i int, g jsonb, n jsonb);\n" + par.map(([g, n], i) => "insert into par values (" + i + "," + (g ? q(JSON.stringify(g)) : "null") + "," + q(JSON.stringify(n)) + ");").join("\n") +
  "\n\\pset format unaligned\n\\pset tuples_only on\nselect i || chr(9) || public.rv_flet_fremskridt(g, n)::text from par order by i;\nrollback;\n";
/* størrelsesloft: 3 gemninger med hver ~15000 tegn nye mærke-nøgler; rækken må aldrig blive > 40000 tegn */
const S = "11111111-1111-1111-1111-1111111111aa", T = "22222222-2222-2222-2222-2222222222aa";
const big = j => q(JSON.stringify({coins: 1, maerker: Object.fromEntries(Array.from({length: 380}, (_, i) => ["M" + j + "-" + i, {ic: "x", navn: "abcdefghij"}]))}));
sql = sql.replace(/\nrollback;\n$/, "\n" +
  "create table if not exists public.students(id uuid primary key, fremskridt jsonb);\ncreate table if not exists public.student_sessions(token uuid, student_id uuid, expires_at timestamptz);\n" +
  "do $r$ begin if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if; end $r$;\n" +
  "grant usage on schema public to anon; grant execute on function public.rv_gem_fremskridt(uuid, jsonb) to anon;\n" +
  "insert into public.students values ('" + S + "', null); insert into public.student_sessions values ('" + T + "', '" + S + "', now() + interval '1 hour');\n" +
  "create temp table loft(i int, ok text, len int); grant all on loft to anon;\nset role anon;\n" +
  "do $d$ declare i int; begin for i in 1..3 loop begin perform public.rv_gem_fremskridt('" + T + "', (array[" + [1, 2, 3].map(big).join(",") + "])[i]::jsonb); insert into loft values (i, 'ok', 0);\n" +
  "  exception when others then insert into loft values (i, sqlerrm, 0); end; end loop; end $d$;\nreset role;\n" +
  "select 'LOFT' || chr(9) || string_agg(i || ':' || ok, ',' order by i) || chr(9) || (select length(fremskridt::text) from public.students where id = '" + S + "') from loft;\nrollback;\n");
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
const R = navn => JSON.parse(ud.split("\n").find(l => l.startsWith(SPI[navn] + "\t")).split("\t")[1]);
let x = R("r2a"); chk(x.coins === 180 && x.tips === 2 && x.look.cap === "roed" && x.hist.R1 && x.akt === 40, "SQL r2a: frisk stilling med lige point nulstiller ikke mønter/tips/udseende/historik");
x = R("r2a2"); chk(x.coins === 180 && x.tips === 2 && x.look.cap === "roed" && x.hist.R1, "SQL r2a (v2 uden akt): det samme via stjerner + ejede ting + niveauer");
x = R("b5"); chk(x.coins === 100 && x.owned.includes("guld") && x.look.cap === "guld", "SQL b5: gammel fane får ikke mønterne tilbage efter køb i en anden fane");
x = R("b5v2"); chk(x.coins === 100 && x.owned.includes("guld"), "SQL b5 (v2 uden akt): det samme");
x = R("koeb"); chk(x.coins === 100 && x.owned.includes("guld"), "SQL: køb på samme stade går igennem");
x = R("tip"); chk(x.coins === 58 && x.tips === 1, "SQL: brugt tip + tjente mønter går igennem (v3)");
x = R("tipv2"); chk(x.coins === 58 && x.tips === 1, "SQL: brugt tip + tjente mønter går igennem (v2 uden akt)");
x = R("ned"); chk(x.lvl.R1 === 1, "SQL: niveau ned går igennem (v3)");
x = R("nedv2"); chk(x.lvl.R1 === 1, "SQL: niveau ned går igennem (v2 uden akt)");
x = R("laengere"); chk(x.coins === 20 && x.akt === 99 && x.story.laas["1"], "SQL: flere point vinder stadig grundstillingen; akt = max");
const lo = ud.split("\n").find(l => l.startsWith("LOFT\t")).split("\t");
chk(/^1:ok,2:ok,3:.*for stort/.test(lo[1]) && +lo[2] <= 40000, "SQL loft: 3. gemning med nye mærker afvises, rækken er " + lo[2] + " tegn (≤ 40000) [" + lo[1].slice(0, 60) + "]");
chk(ok >= N + 2 + Object.keys(SPEC).length, "SQL og mock giver samme fletning på " + par.length + " stillinger");
if (!process.env.RV_BEHOLD) fs.rmSync(tmp, {recursive: true});
console.log((fejl ? fejl + " FEJL, " : "") + ok + " ok");
process.exit(fejl ? 1 : 0);
