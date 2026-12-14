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
  await p.fill("#nm", "Testløber"); await p.click('#klBtns button[data-k="4"]'); await p.click("#bSolo");
  await p.waitForFunction(() => __T.S.flow === "run");
  await p.evaluate(() => __T.step(1.5)); await p.screenshot({path: SHOTS + "/1_start.png"});
  check(await p.evaluate(() => __T.S.lv === 2 && __T.S.gates.length >= 2), "frit løb, 4. klasse, starter i den lette ende (niveau 2) med porte forude");
  check(await p.evaluate(() => __T.S.v < 6.2), "løberen er langsommere end før (fart " + await p.evaluate(() => __T.S.v.toFixed(2)) + ")");
  // kør hen mod første port og vis prompten
  await p.evaluate(() => __T.step(4)); await p.screenshot({path: SHOTS + "/2_port.png"});
  // 6 rigtige porte i træk (svæv over forhindringer) → niveau op
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const S = __T.S, g = __T.nextGate(); S.laneI = g.spec.correct; S.x = [-2.6, 0, 2.6][g.spec.correct]; S.inv = 99; S.syms = 0; const t = (g.d - S.dist) / S.v + 0.2; __T.step(t); }); }
  const a = await p.evaluate(() => ({pts: __T.S.pts, lv: __T.S.lv, r: __T.S.gatesRight, n: __T.S.gatesTotal}));
  check(a.r === 6 && a.n === 6 && a.pts === 60, `6 rigtige porte giver 60 point (${JSON.stringify(a)})`);
  check(a.lv === 3, "4 af 5 rigtige → niveau op (2 → 3), og ikke over klassetrinnets loft");
  // 5 forkerte → niveau ned
  for (let i = 0; i < 5; i++) { await p.evaluate(() => { const S = __T.S, g = __T.nextGate(); S.laneI = (g.spec.correct + 1) % 3; S.x = [-2.6, 0, 2.6][S.laneI]; S.inv = 99; S.syms = 0; __T.step((g.d - S.dist) / S.v + 0.2); }); }
  await p.screenshot({path: SHOTS + "/3_forkert.png"});
  const b = await p.evaluate(() => ({lv: __T.S.lv, pts: __T.S.pts, toast: document.getElementById("toast").textContent}));
  check(b.lv === 2 && b.pts === 60, `forkerte svar koster ingen point, niveau ned (${JSON.stringify(b)})`);
  check(/✘|Niveau/.test(b.toast), "forklaring vises ved forkert svar: " + b.toast.slice(0, 70));
  // symboler samles
  const syms = await p.evaluate(() => { const S = __T.S; S.inv = 0; const s = S.symbols.find(s => !s.got && s.d > S.dist + 3 && s.h <= 1.01); S.laneI = s.lane; S.x = [-2.6, 0, 2.6][s.lane]; S.y = Math.max(0, s.h - 1); S.vy = 0; const before = S.syms; for (let i = 0; i < 600 && S.dist < s.d + 0.6; i++) { S.x = [-2.6, 0, 2.6][s.lane]; S.y = 0; __T.step(1 / 60); } return [before, S.syms]; });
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
  await p.evaluate(() => { const S = __T.S; S.inv = 0; S.y = 0; S.hearts = 3; for (let i = 0; i < 400 && S.flow === "run"; i++) { const o = S.obs.find(o => !o.hit && o.type !== "ice" && o.d > S.dist); S.syms = 0; if (o) { S.laneI = (o.type === "log" || o.type === "hole") ? 1 : o.lane; S.x = [-2.6, 0, 2.6][S.laneI]; } __T.step(0.5); } });
  await p.waitForFunction(() => __T.S.flow === "result", null, {timeout: 15000, polling: 200}).catch(() => {});
  const e = await p.evaluate(() => ({flow: __T.S.flow, hearts: __T.S.hearts, res: document.getElementById("result").hidden}));
  check(e.hearts <= 0 && e.flow === "result" && !e.res, `forhindringer koster hjerter, og løbet slutter (${JSON.stringify(e)})`);
  await p.screenshot({path: SHOTS + "/5_resultat.png"});
  // ---- baner fra A til B, stjerner, mønter, butik ----
  await p.click("#rMenu"); await p.click('#klBtns button[data-k="3"]'); await p.click("#bMap");
  const mp0 = await p.evaluate(() => [...document.querySelectorAll("#mapG button")].map(b => b.disabled));
  check(mp0.length === 10 && !mp0[0] && mp0.slice(1).every(Boolean), "banekortet har 10 baner, kun den første er åben");
  await p.screenshot({path: SHOTS + "/b1_banekort.png"});
  const coins0 = await p.evaluate(() => __T.SV.coins);
  await p.click('#mapG button[data-i="0"]'); await p.waitForFunction(() => __T.S.flow === "run");
  const bi = await p.evaluate(() => { const S = __T.S; let t = 0; for (let d = 0; d < S.finishD; d += 1) t += 1 / (3.2 + 3.8 * Math.pow(d / S.finishD, 1.15)); return {mode: S.mode, navn: S.bane.navn, fin: S.finishD, secs: Math.round(t), v0: S.v}; });
  await p.evaluate(() => { __T.S.inv = 99; __T.S.syms = 0; __T.step(0.5); });
  check(await p.evaluate(() => __T.S.v < 3.6), "han går i starten af banen (fart " + (await p.evaluate(() => __T.S.v)).toFixed(2) + ")");
  check(bi.mode === "bane" && bi.fin > 0 && bi.secs >= 110 && bi.secs <= 170, `banen har et mål efter ca. ${bi.secs} sek. løb (${bi.navn})`);
  const trinSeen = [];
  for (let i = 0; i < 12; i++) trinSeen.push(await p.evaluate(() => { const S = __T.S, g = __T.nextGate(); if (!g) return -1; const tr = g.trin; S.laneI = g.spec.correct; S.x = [-2.6, 0, 2.6][S.laneI]; S.inv = 99; S.syms = 0; __T.step((g.d - S.dist) / S.v + 0.2); return tr; }));
  check(trinSeen.join("") === "000011112222", "port 1-4 = trin 1, 5-8 = trin 2, 9-12 = trin 3 (" + trinSeen.join("") + ")");
  check(await p.evaluate(() => __T.S.gatesTotal === 12 && !__T.nextGate()), "banen har præcis 12 porte");
  const late = await p.evaluate(() => ({v: __T.S.v, trin: __T.S.trin}));
  check(late.v > 6.3 && late.trin === 2, `mod målet løber han (fart ${late.v.toFixed(2)}) og er på trin 3`);
  await p.evaluate(() => { const S = __T.S; S.inv = 99; S.syms = 0; __T.step(40); });
  await p.waitForFunction(() => !document.getElementById("result").hidden, null, {timeout: 4000}).catch(() => {});
  const r1 = await p.evaluate(() => ({txt: document.getElementById("resBox").textContent, coins: __T.SV.coins, st: (__T.SV.stars[3] || [])[0]}));
  check(/I mål/.test(r1.txt) && /⭐⭐⭐/.test(r1.txt) && r1.st === 3, "i mål med 12 rigtige giver tre stjerner");
  check(r1.coins === coins0 + 120, `point bliver til mønter (${coins0} → ${r1.coins})`);
  await p.screenshot({path: SHOTS + "/b2_maal.png"});
  await p.click("#rMap");
  check(await p.evaluate(() => !document.querySelector('#mapG button[data-i="1"]').disabled), "bane 2 er nu låst op");
  // at løbe igennem med forkerte svar giver ingen stjerne og låser ikke op
  await p.click('#mapG button[data-i="1"]'); await p.waitForFunction(() => __T.S.flow === "run");
  for (let i = 0; i < 12; i++) await p.evaluate(i => { const S = __T.S, g = __T.nextGate(); if (!g) return; S.laneI = i < 5 ? g.spec.correct : (g.spec.correct + 1) % 3; S.x = [-2.6, 0, 2.6][S.laneI]; S.inv = 99; S.syms = 0; __T.step((g.d - S.dist) / S.v + 0.2); }, i);
  await p.evaluate(() => { const S = __T.S; S.inv = 99; S.syms = 0; __T.step(40); });
  await p.waitForFunction(() => !document.getElementById("result").hidden, null, {timeout: 4000}).catch(() => {});
  check(await p.evaluate(() => /6 rigtige for en stjerne/.test(document.getElementById("resBox").textContent) && !(__T.SV.stars[3] || [])[1]), "i mål med kun 5 rigtige giver ingen stjerne og låser ikke bane 3 op");
  await p.click("#rMap");
  // målkisten: 10 regnetegn ved målet åbner en quest med banens emne
  await p.click('#mapG button[data-i="1"]'); await p.waitForFunction(() => __T.S.flow === "run");
  await p.evaluate(() => { const S = __T.S; for (let i = 0; i < 6000 && S.flow === "run"; i++) { S.inv = 99; S.y = 3; S.vy = 0; S.syms = 10; __T.step(1 / 20); } });
  check(await p.evaluate(() => __T.S.flow === "quest" && /Målkisten/.test(document.querySelector("#quest h2").textContent) && /\+/.test(document.getElementById("qQ").textContent)), "ved målet åbner målkisten med banens regnestykker (plus til 20)");
  await p.screenshot({path: SHOTS + "/b3_maalkiste.png"});
  for (let i = 0; i < 2; i++) await p.evaluate(() => { document.getElementById("qIn").value = window.OPG.fmt(__T.Q.cur.a); __T.questAnswer(); });
  await p.evaluate(() => { __T.S.t += 40; }); await p.waitForTimeout(300);
  await p.waitForFunction(() => !document.getElementById("result").hidden, null, {timeout: 4000}).catch(() => {});
  check(/Målkisten: 2 rigtige/.test(await p.textContent("#resBox")), "målkistens resultat vises på resultatskærmen");
  // butik: køb springfjedre og en ninjadragt
  await p.click("#rShop");
  await p.evaluate(() => { __T.SV.coins = Math.max(__T.SV.coins, 1000); __T.openShop("map"); });
  await p.click('#shopG button[data-up="hop"]');
  check(await p.evaluate(() => __T.SV.up.hop === 1 && __T.SV.coins === 900), "køb springfjedre for 100 mønter");
  await p.click('#skinG button[data-sk="ninja"]');
  check(await p.evaluate(() => __T.SV.skin === "ninja" && __T.SV.coins === 600 && JSON.parse(localStorage.getItem("talloebet")).skin === "ninja"), "køb og vælg ninjadragt – gemmes i browseren");
  await p.click('#shopG button[data-up="briller"]'); await p.click('#shopG button[data-up="hjerte"]');
  await p.screenshot({path: SHOTS + "/b4_butik.png"});
  await p.click("#shopBack"); await p.click('#mapG button[data-i="0"]'); await p.waitForFunction(() => __T.S.flow === "run");
  const ab = await p.evaluate(() => { const S = __T.S; S.y = 0; S.vy = 0; S.flow = "run"; __T.jump(); return {vy: S.vy, maxH: S.maxH, hints: S.hints}; });
  check(ab.vy > 9.5 && ab.maxH === 4 && ab.hints === 2, `evnerne virker i banen: hop ${ab.vy.toFixed(1)}, ${ab.maxH} hjerter, ${ab.hints} hjælp`);
  const hint = await p.evaluate(() => { const g = __T.nextGate(); __T.S.flow = "run"; __T.useHint(); return {elim: g.elim, correct: g.spec.correct, left: __T.S.hints}; });
  check(hint.elim != null && hint.elim !== hint.correct && hint.left === 1, "regnebrillerne fjerner et forkert svar, aldrig det rigtige");
  await p.screenshot({path: SHOTS + "/b5_regnebriller.png"});
  // verdenerne har hver deres forhindringer og landskab
  const banerMedVerden = await p.evaluate(() => window.OPG.baner(3).map(b => b.world));
  for (let w = 0; w < 5; w++) {
    const i = banerMedVerden.indexOf(w);
    await p.evaluate(i => { __T.SV.stars[3] = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3]; __T.startBane(i); }, i);
    await p.waitForFunction(() => __T.S.flow === "run");
    const info = await p.evaluate(() => { const S = __T.S, seen = new Set(); S.inv = 99; for (let k = 0; k < 40 && S.flow === "run"; k++) { S.syms = 0; S.inv = 99; __T.step(1); S.obs.forEach(o => seen.add(o.type)); } return {w: S.worldI, types: [...seen], deco: __T.trees[0].children[1].geometry.type}; });
    console.log("  verden", w, JSON.stringify(info));
    const want = __W => ({0: ["log", "rock"], 1: ["barrel", "rock"], 2: ["snowball", "ice", "rock"], 3: ["hole", "pillar"], 4: ["log", "hole", "pillar", "barrel"]})[__W];
    check(info.w === w && info.types.some(t => want(w).includes(t)), `verden ${w} har sine egne forhindringer (${info.types.join(", ")})`);
    await p.screenshot({path: SHOTS + `/b6_verden${w}.png`});
  }
  const hul = await p.evaluate(() => { __T.startBane(3); return 1; }); await p.waitForFunction(() => __T.S.flow === "run");
  const hole = await p.evaluate(() => { const S = __T.S; for (let k = 0; k < 2000 && !S.obs.some(o => o.type === "hole" && o.d > S.dist + 8); k++) { S.inv = 99; S.syms = 0; __T.step(0.25); } const o = S.obs.find(o => o.type === "hole" && o.d > S.dist + 8); S.y = 0; S.vy = 0; for (let k = 0; k < 6000 && S.dist < o.d - 3; k++) { S.inv = 99; S.y = 0; S.vy = 0; S.syms = 0; __T.step(1 / 60); } S.inv = 0; const h = S.hearts; for (let k = 0; k < 600 && S.dist < o.d + 1; k++) { S.y = 0; S.vy = 0; __T.step(1 / 60); } return [h, S.hearts]; });
  check(hole[1] === hole[0] - 1, `hullet koster et hjerte, hvis man ikke hopper (${hole})`);
  await p.evaluate(() => { __T.S.flow = "result"; document.getElementById("result").hidden = false; });
  await p.evaluate(() => { document.getElementById("result").hidden = true; document.getElementById("menu").hidden = false; __T.S.flow = "menu"; __T.SV.up.hjerte = 1; });
  // skærmbilleder af de højere niveauer (læsbarhed)
  await p.click("#bSolo"); await p.waitForFunction(() => __T.S.flow === "run");
  await p.evaluate(() => { __T.S.lv = 6; __T.S.themeLeft = 0; __T.S.inv = 99; __T.step(9); });
  await p.screenshot({path: SHOTS + "/6_niveau6.png"});
  // flerspiller: vært + deltager i to faner
  const p1 = await open(ctx, errs), p2 = await open(ctx, errs);
  await p1.fill("#nm", "Vært"); await p1.click("#bHost");
  const code = await p1.textContent("#lCode");
  await p2.fill("#nm", "Gæst"); await p2.fill("#jc", code.toLowerCase()); await p2.click("#bJoin");
  await p1.waitForFunction(() => document.querySelectorAll("#lList tr").length === 2, null, {timeout: 6000}).catch(() => {});
  await p2.waitForFunction(() => document.querySelectorAll("#lList tr").length === 2, null, {timeout: 6000}).catch(() => {});
  console.log("  lobby:", await p1.evaluate(() => document.getElementById("lList").textContent), "|", await p2.evaluate(() => document.getElementById("lList").textContent + " " + document.getElementById("lInfo").textContent));
  check(await p1.evaluate(() => document.querySelectorAll("#lList tr").length) === 2 && await p2.evaluate(() => document.querySelectorAll("#lList tr").length) === 2, "begge ser hinanden i lobbyen (kode " + code + ")");
  await p1.screenshot({path: SHOTS + "/7_lobby.png"});
  await p1.selectOption("#lDur", "3"); await p1.click("#lStart");
  await p2.waitForFunction(() => __T.S.flow === "run", null, {timeout: 4000}); await p1.waitForFunction(() => __T.S.flow === "run");
  check(await p1.evaluate(() => __T.S.seed) === await p2.evaluate(() => __T.S.seed), "samme bane (seed) for begge");
  check(await p.evaluate(() => __T.S.maxH) === 4 && await p1.evaluate(() => __T.S.maxH === 3 && __T.U("hjerte") === 0), "evner tæller ikke i spil med kode (retfærdigt)");
  for (let i = 0; i < 4; i++) { await p2.evaluate(() => { const S = __T.S, g = __T.nextGate(); S.laneI = g.spec.correct; S.x = [-2.6, 0, 2.6][S.laneI]; S.inv = 99; S.syms = 0; __T.step((g.d - S.dist) / S.v + 0.3); }); await p1.evaluate(() => { const S = __T.S; S.inv = 99; S.syms = 0; __T.step(2); }); await p1.waitForTimeout(80); }
  await p1.evaluate(() => __T.step(0.1));
  await p1.waitForTimeout(700); await p1.evaluate(() => __T.step(0.05));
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
  // ---- klassespil: lærerskærm + 3 elever + 1 der kommer for sent ----
  const T = await ctx.newPage(); await T.setViewportSize({width: 1280, height: 800});
  T.on("pageerror", e => errs.push("vaert: " + e.message));
  await T.route(/supabase\.js/, r => r.fulfill({path: DIR + "/mock_supabase.js", contentType: "text/javascript"}));
  await T.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await T.goto("http://localhost:8765/talloebet/vaert.html?test=1");
  await T.click("#bNew"); await T.waitForSelector("#s2:not([hidden])");
  const kode = await T.textContent("#code");
  const elever = [];
  for (const nm of ["Ida", "Malik", "Noah"]) { const e = await open(ctx, errs); await e.fill("#nm", nm); await e.fill("#jc", kode); await e.click("#bJoin"); elever.push(e); }
  await T.waitForFunction(() => document.getElementById("count").textContent === "3", null, {timeout: 5000}).catch(() => {});
  check(await T.textContent("#count") === "3", "lærerskærmen viser 3 elever i lobbyen");
  await elever[0].waitForFunction(() => /klassens løb/.test(document.getElementById("lInfo").textContent), null, {timeout: 4000}).catch(() => {});
  check(/klassens løb/.test(await elever[0].textContent("#lInfo")), "eleven får besked om, at det er et klassespil");
  await T.screenshot({path: SHOTS + "/10_klasse_lobby.png"});
  await T.selectOption("#dur", "3"); await T.click("#bStart");
  for (const e of elever) await e.waitForFunction(() => __T.S.flow === "run", null, {timeout: 5000});
  check(new Set(await Promise.all(elever.map(e => e.evaluate(() => __T.S.seed)))).size === 1, "alle elever får samme bane");
  // Ida svarer rigtigt 4 gange, Malik 2 rigtige + 1 forkert, Noah intet
  const svar = async (e, plan) => { for (const ok of plan) await e.evaluate(ok => { const S = __T.S, g = __T.nextGate(); S.laneI = ok ? g.spec.correct : (g.spec.correct + 1) % 3; S.x = [-2.6, 0, 2.6][S.laneI]; S.inv = 99; S.syms = 0; __T.step((g.d - S.dist) / S.v + 0.3); }, ok); };
  await svar(elever[0], [1, 1, 1, 1]); await svar(elever[1], [1, 1, 0]);
  for (const e of elever.slice(0, 2)) await e.evaluate(() => { __T.S.inv = 99; __T.S.syms = 0; __T.step(1.7); });   // testuret står stille mellem trin: lad den sidste pointbesked gå
  await T.waitForTimeout(2600);
  const tavle = await T.textContent("#board");
  check(/Ida.*40/.test(tavle) && /Malik.*20/.test(tavle), "lærerens tavle viser point live: " + tavle.replace(/\s+/g, " ").slice(0, 60));
  check(/6 rigtige svar/.test(await T.textContent("#classStat")) && /86 % rigtige af 7/.test(await T.textContent("#classPct")), "klassens rigtige svar tælles: " + await T.textContent("#classStat"));
  await elever[1].evaluate(() => __T.step(0.1));
  const mb = await elever[1].evaluate(() => document.getElementById("board").textContent);
  check(/1\. Ida40/.test(mb) && /Malik20/.test(mb) && /3 løbere/.test(mb), "eleven ser klassens top + egen placering: " + mb);
  // en elev kommer for sent
  const sen = await open(ctx, errs); await sen.fill("#nm", "Sofie"); await sen.fill("#jc", kode); await sen.click("#bJoin");
  await sen.waitForFunction(() => __T.S.flow === "run" || __T.S.flow === "countdown", null, {timeout: 6000}).catch(() => {});
  check(await sen.evaluate(() => ["run", "countdown"].includes(__T.S.flow)), "elev, der kommer for sent, hopper direkte ind i løbet");
  check(await sen.evaluate(() => __T.S.endAt - __T.now()) < 185000, "den sene elev får resten af tiden, ikke en ny spiltid");
  await T.screenshot({path: SHOTS + "/11_klasse_tavle.png"});
  // tiden udløber hos læreren
  await T.evaluate(() => { __H.skip(200000); __H.tick(); });
  await T.waitForSelector("#s4:not([hidden])", {timeout: 4000});
  for (const e of [...elever, sen]) await e.waitForFunction(() => !document.getElementById("result").hidden, null, {timeout: 6000}).catch(() => {});
  const r0 = await elever[0].evaluate(() => document.getElementById("resBox").textContent);
  check(/nr\. 1 af 4/.test(r0), "Ida ser sin placering: nr. 1 af 4");
  await T.waitForTimeout(800);
  const tres = await T.evaluate(() => document.getElementById("s4").textContent);
  check(/Ida/.test(tres) && /Klassens opsamling/.test(tres) && /%/.test(tres), "lærerens resultat med podie og opsamling pr. emne");
  await T.screenshot({path: SHOTS + "/12_klasse_resultat.png", fullPage: true});
  // nyt løb med samme kode: eleverne på resultatskærmen kommer automatisk med
  await T.click("#bAgain"); await T.click("#bStart");
  await elever[2].waitForFunction(() => __T.S.flow === "run", null, {timeout: 5000}).catch(() => {});
  check(await elever[2].evaluate(() => __T.S.flow === "run" && __T.S.pts === 0), "»nyt løb« starter eleverne igen fra 0 point");
  // reviewer-fund: »Afslut nu« under nedtællingen må ikke genstarte løbet
  await T.click("#bStop");
  await elever[1].waitForFunction(() => __T.S.flow === "result", null, {timeout: 5000}).catch(() => {});
  await elever[1].waitForTimeout(4200);
  check(await elever[1].evaluate(() => __T.S.flow === "result" && !document.getElementById("result").hidden), "afslutning midt i nedtællingen bliver ved resultatskærmen");
  // reviewer-fund: elev går til menuen og deltager igen → ingen dublet
  await T.click("#bAgain");
  await elever[0].click("#rMenu"); await elever[0].fill("#jc", kode); await elever[0].click("#bJoin");
  await T.waitForTimeout(1500);
  check(await T.textContent("#count") === "4", "elev der deltager igen står kun én gang (" + await T.textContent("#count") + ")");
  // reviewer-fund: genforbindelse hos gruppe-vært nulstiller ikke deltagerlisten
  const h1 = await open(ctx, errs), h2 = await open(ctx, errs);
  await h1.fill("#nm", "Vært2"); await h1.click("#bHost"); const k2 = await h1.textContent("#lCode");
  await h2.fill("#nm", "Gæst2"); await h2.fill("#jc", k2); await h2.click("#bJoin");
  await h1.waitForFunction(() => __T.S.mp.roster.length === 2, null, {timeout: 6000}).catch(() => {});
  await h1.evaluate(() => window.__mock.resubscribe()); await h1.waitForTimeout(300);
  check(await h1.evaluate(() => __T.S.mp.roster.length) === 2, "genforbindelse bevarer gruppens deltagerliste");
  // reviewer-fund: værten forlader gruppen → gæsten får besked
  await h1.click("#lBack");
  await h2.waitForFunction(() => /lukket/.test(document.getElementById("mErr").textContent), null, {timeout: 4000}).catch(() => {});
  check(/lukket/.test(await h2.textContent("#mErr")), "gæsten får besked, når værten lukker spillet");
  check(errs.length === 0, "ingen JS-fejl" + (errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""));
  await br.close(); srv.close();
  console.log(fails ? `${fails} FEJL` : "ALT OK"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
