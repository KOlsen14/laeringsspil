/* Playwright-test af Talløbet: solo-løb, porte, niveau, quest, forhindringer, flerspiller (mock).
   node test_talloebet.js  → screenshots i shots/ */
const {chromium} = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const DIR = __dirname, ROOT = path.resolve(DIR, "../../.."), SHOTS = DIR + "/shots";
fs.mkdirSync(SHOTS, {recursive: true});
const THREE_LOCAL = process.env.THREE_JS || "/tmp/t3/node_modules/three/build/three.module.min.js";
let fails = 0; const check = (c, m) => { console.log((c ? "  ok  " : "  FEJL ") + m); if (!c) fails++; };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f.endsWith("/") ? f + "index.html" : f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {"content-type": f.endsWith(".js") ? "text/javascript" : "text/html"}); r.end(d); }); }).listen(8765);
async function open(ctx, errs) {
  const p = await ctx.newPage(); await p.setViewportSize({width: 1280, height: 720});
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error" && !/fonts|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.route(/three\.module\.min\.js/, r => r.fulfill({path: THREE_LOCAL, contentType: "text/javascript"}));
  await p.route(/supabase\.js/, r => r.fulfill({path: DIR + "/mock_supabase.js", contentType: "text/javascript"}));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto("http://localhost:8765/talloebet/?test=1"); await p.waitForFunction(() => window.__T);
  return p;
}
const steer = p => p.evaluate(want => { const S = __T.S; const g = __T.nextGate(); if (g) S.laneI = want === "right" ? g.spec.correct : (g.spec.correct + 1) % 3; S.y = 3; S.vy = 0; S.inv = 9; }, "right");
(async () => {
  const br = await chromium.launch({args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"]});
  const ctx = await br.newContext(); const errs = [];
  const p = await open(ctx, errs);
  await p.fill("#nm", "Testløber"); await p.click('#lvBtns button[data-lv="3"]'); await p.click("#bSolo");
  await p.waitForFunction(() => __T.S.flow === "run");
  await p.evaluate(() => __T.step(1.5)); await p.screenshot({path: SHOTS + "/1_start.png"});
  check(await p.evaluate(() => __T.S.lv === 3 && __T.S.gates.length >= 2), "solo starter på valgt niveau med porte forude");
  // kør hen mod første port og vis prompten
  await p.evaluate(() => __T.step(4)); await p.screenshot({path: SHOTS + "/2_port.png"});
  // 6 rigtige porte i træk (svæv over forhindringer) → niveau op
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const S = __T.S, g = __T.nextGate(); S.laneI = g.spec.correct; S.x = [-2.6, 0, 2.6][g.spec.correct]; S.inv = 99; S.syms = 0; const t = (g.d - S.dist) / S.v + 0.2; __T.step(t); }); }
  const a = await p.evaluate(() => ({pts: __T.S.pts, lv: __T.S.lv, r: __T.S.gatesRight, n: __T.S.gatesTotal}));
  check(a.r === 6 && a.n === 6 && a.pts === 60, `6 rigtige porte giver 60 point (${JSON.stringify(a)})`);
  check(a.lv === 4, "4 af 5 rigtige → niveau op (3 → 4)");
  // 5 forkerte → niveau ned
  for (let i = 0; i < 5; i++) { await p.evaluate(() => { const S = __T.S, g = __T.nextGate(); S.laneI = (g.spec.correct + 1) % 3; S.x = [-2.6, 0, 2.6][S.laneI]; S.inv = 99; S.syms = 0; __T.step((g.d - S.dist) / S.v + 0.2); }); }
  await p.screenshot({path: SHOTS + "/3_forkert.png"});
  const b = await p.evaluate(() => ({lv: __T.S.lv, pts: __T.S.pts, toast: document.getElementById("toast").textContent}));
  check(b.lv === 3 && b.pts === 60, `forkerte svar koster ingen point, niveau ned (${JSON.stringify(b)})`);
  check(/✘|Niveau/.test(b.toast), "forklaring vises ved forkert svar: " + b.toast.slice(0, 70));
  // symboler samles
  const syms = await p.evaluate(() => { const S = __T.S; S.inv = 0; const s = S.symbols.find(s => !s.got && s.d > S.dist + 3); S.laneI = s.lane; S.x = [-2.6, 0, 2.6][s.lane]; S.y = Math.max(0, s.h - 1); S.vy = 0; const before = S.syms; __T.step((s.d - S.dist) / S.v + 0.05); return [before, S.syms]; });
  check(syms[1] > syms[0], `symbol samles op (${syms})`);
  // quest
  await p.evaluate(() => { const S = __T.S; S.syms = 10; S.symOps = {"×": 10}; S.gates.forEach(g => g.done = true); __T.step(0.1); });
  check(await p.evaluate(() => __T.S.flow === "quest" && !document.getElementById("quest").hidden), "fuld symbolkiste starter quest");
  await p.screenshot({path: SHOTS + "/4_quest.png"});
  for (let i = 0; i < 4; i++) await p.evaluate(() => { document.getElementById("qIn").value = __T.OPG ? "" : window.OPG.fmt(__T.Q.cur.a); __T.questAnswer(); });
  await p.evaluate(() => { document.getElementById("qIn").value = "99999"; __T.questAnswer(); });
  const q = await p.evaluate(() => ({n: __T.Q.n, pts: __T.S.pts, fb: document.getElementById("qFb").textContent}));
  check(q.n === 4 && q.pts === 100, `quest: 4 rigtige = +40 point (${JSON.stringify(q)})`);
  check(/✘/.test(q.fb), "forkert quest-svar viser facit: " + q.fb);
  await p.evaluate(() => { __T.S.t += 46; }); await p.waitForTimeout(250);
  await p.waitForFunction(() => __T.S.flow === "run", null, {timeout: 3000});
  check(await p.evaluate(() => __T.S.syms === 0 && document.getElementById("quest").hidden), "questen slutter efter 45 sek., kisten tømmes, løbet fortsætter");
  // forhindringer: lad spilleren løbe uden hjælp, til hjerterne er brugt
  await p.evaluate(() => { const S = __T.S; S.inv = 0; S.y = 0; S.hearts = 3; for (let i = 0; i < 400 && S.flow === "run"; i++) { const o = S.obs.find(o => !o.hit && o.d > S.dist); S.syms = 0; if (o) { S.laneI = o.type === "log" ? 1 : o.lane; S.x = [-2.6, 0, 2.6][S.laneI]; } __T.step(0.5); } });
  await p.waitForTimeout(1200);
  const e = await p.evaluate(() => ({flow: __T.S.flow, hearts: __T.S.hearts, res: document.getElementById("result").hidden}));
  check(e.hearts <= 0 && e.flow === "result" && !e.res, `forhindringer koster hjerter, og løbet slutter (${JSON.stringify(e)})`);
  await p.screenshot({path: SHOTS + "/5_resultat.png"});
  // skærmbilleder af de højere niveauer (læsbarhed)
  await p.click("#rAgain"); await p.waitForFunction(() => __T.S.flow === "run");
  await p.evaluate(() => { __T.S.lv = 6; __T.S.themeLeft = 0; __T.S.inv = 99; __T.step(9); });
  await p.screenshot({path: SHOTS + "/6_niveau6.png"});
  // flerspiller: vært + deltager i to faner
  const p1 = await open(ctx, errs), p2 = await open(ctx, errs);
  await p1.fill("#nm", "Vært"); await p1.click("#bHost");
  const code = await p1.textContent("#lCode");
  await p2.fill("#nm", "Gæst"); await p2.fill("#jc", code.toLowerCase()); await p2.click("#bJoin");
  await p1.waitForFunction(() => document.querySelectorAll("#lList tr").length === 2, null, {timeout: 4000}).catch(() => {});
  check(await p1.evaluate(() => document.querySelectorAll("#lList tr").length) === 2 && await p2.evaluate(() => document.querySelectorAll("#lList tr").length) === 2, "begge ser hinanden i lobbyen (kode " + code + ")");
  await p1.screenshot({path: SHOTS + "/7_lobby.png"});
  await p1.selectOption("#lDur", "3"); await p1.click("#lStart");
  await p2.waitForFunction(() => __T.S.flow === "run", null, {timeout: 4000}); await p1.waitForFunction(() => __T.S.flow === "run");
  check(await p1.evaluate(() => __T.S.seed) === await p2.evaluate(() => __T.S.seed), "samme bane (seed) for begge");
  for (let i = 0; i < 4; i++) { await p2.evaluate(() => { const S = __T.S, g = __T.nextGate(); S.laneI = g.spec.correct; S.x = [-2.6, 0, 2.6][S.laneI]; S.inv = 99; S.syms = 0; __T.step((g.d - S.dist) / S.v + 0.3); }); await p1.evaluate(() => { const S = __T.S; S.inv = 99; S.syms = 0; __T.step(2); }); await p1.waitForTimeout(80); }
  await p1.evaluate(() => __T.step(0.1));
  const g2 = await p2.evaluate(() => ({pts: __T.S.pts, r: __T.S.gatesRight, n: __T.S.gatesTotal}));
  console.log("  gæst:", JSON.stringify(g2));
  const sb = await p1.evaluate(() => document.getElementById("board").textContent);
  check(/Gæst/.test(sb) && sb.includes("Gæst" + g2.pts) && g2.pts > 0, "værten ser gæstens point på tavlen: " + sb);
  check(await p1.evaluate(() => [...__T.S.mp.others.values()].some(o => o.mesh)), "gæsten vises som spøgelsesløber");
  await p1.screenshot({path: SHOTS + "/8_flerspiller.png"});
  // tiden løber ud → stilling
  await p1.evaluate(() => { __T.S.t += 200; __T.step(0.1); }); await p2.evaluate(() => { __T.S.t += 200; __T.step(0.1); });
  await p1.waitForFunction(() => !document.getElementById("result").hidden, null, {timeout: 4000});
  const res = await p1.evaluate(() => document.getElementById("resBox").textContent);
  check(/Stilling/.test(res) && /Gæst/.test(res) && /Tiden er gået/.test(res), "slutstilling vises efter spiltiden");
  await p1.screenshot({path: SHOTS + "/9_stilling.png"});
  check(errs.length === 0, "ingen JS-fejl" + (errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""));
  await br.close(); srv.close();
  console.log(fails ? `${fails} FEJL` : "ALT OK"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
