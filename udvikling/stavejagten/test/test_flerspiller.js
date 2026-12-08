/* Playwright-test af Stavejagten som fælles spil – kører med mock_game.js i stedet for Supabase.
   node test_flerspiller.js   → screenshots i shots/ og en kort log. */
const {chromium} = require("playwright");
const fs = require("fs");
const path = require("path");
const DIR = __dirname, SHOTS = DIR + "/shots";
const SRC = path.resolve(DIR, "../../../stavejagten"); // de udgivne filer
fs.mkdirSync(SHOTS, {recursive: true});
const CDN = '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>';
for (const [src, dst] of [["index.html", "_t_index.html"], ["vaert.html", "_t_vaert.html"]]) {
  const s = fs.readFileSync(SRC + "/" + src, "utf8");
  if (!s.includes(CDN)) throw new Error("CDN-tag mangler i " + src);
  fs.writeFileSync(DIR + "/" + dst, s.replace(CDN, '<script src="mock_game.js"></script>'));
}
const log = (...a) => console.log(...a);
let fails = 0; const check = (c, msg) => { if (c) log("  ok  " + msg); else { fails++; log("  FEJL " + msg); } };

function watch(p, errs) {
  p.on("pageerror", e => errs.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|fonts\.g/.test(m.text())) errs.push("console: " + m.text()); });
}
const mdText = p => p.$eval("#md", e => e.innerText).catch(() => "");
const ovOpen = p => p.$eval("#ov", e => !e.hidden);

/* Ét skridt i en modal: kister, spillerliste, spørgsmål (svarer rigtigt med sandsynlighed pRight), Videre, OK */
async function step(p, pRight = .85) {
  const chest = await p.$(".chests button:not([disabled])"); if (chest) { await chest.click(); return "kiste"; }
  const pk = await p.$(".pick button"); if (pk) { await pk.click(); return "vælg"; }
  const nx = await p.$("#nx"); if (nx) { await nx.click(); return "videre"; }
  const right = Math.random() < pRight;
  const f = await p.evaluate(() => window.__sj.S.curQ && window.__sj.S.curQ.f);
  const opts = await p.$$(".opts button:not([disabled])");
  if (opts.length) {
    let tgt = null; for (const o of opts) { const v = await o.getAttribute("data-v"); if ((v === f) === right) { tgt = o; break; } }
    await (tgt || opts[0]).click(); return "svar";
  }
  const ti = await p.$("#ti:not([disabled])");
  if (ti) { await ti.fill(right ? f : "xx"); await p.keyboard.press("Enter"); return "svar"; }
  const ok1 = await p.$("#ok1"); if (ok1) { await ok1.click(); return "ok"; }
  return null;
}
async function drive(p, until, max = 80, pRight) {
  for (let i = 0; i < max; i++) {
    const t = await mdText(p);
    if (until.test(t)) return t;
    const r = await step(p, pRight);
    await p.waitForTimeout(r ? 120 : 400);
  }
  return await mdText(p);
}
async function waitFor(p, re, ms = 15000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const t = await mdText(p); if (re.test(t)) return t; await p.waitForTimeout(250); } return await mdText(p); }
const pts = p => p.evaluate(() => window.__mock.st.players.find(x => x.pid === "me").points);

(async () => {
  const b = await chromium.launch();

  /* ================= ELEV: fælles spil ================= */
  log("ELEVSPIL (fælles)");
  const p = await b.newPage({viewport: {width: 1280, height: 860}}); const errs = []; watch(p, errs);
  await p.goto("file://" + DIR + "/_t_index.html"); await p.waitForTimeout(500);
  await p.fill("#lc", "482913"); await p.fill("#la", "Lynræv-17"); await p.fill("#lp", "1234"); await p.click("#lf button.main");
  let t = await waitFor(p, /Venter på at din lærer/);
  check(/Venter på at din lærer/.test(t), "ventesiden vises, når intet spil er åbent");
  await p.screenshot({path: SHOTS + "/01_venter.png"});
  await p.evaluate(() => window.__mock.open());
  t = await waitFor(p, /Du er inde/);
  check(/Du er inde/.test(t), "lobby efter læreren åbner");
  await p.waitForTimeout(2300); t = await mdText(p);
  check(/4\s*elever er klar/.test(t), "lobby viser antal elever (" + t.replace(/\s+/g, " ").slice(0, 90) + ")");
  await p.screenshot({path: SHOTS + "/02_lobby.png"});
  await p.evaluate(() => window.__mock.start());
  for (let i = 0; i < 40 && await ovOpen(p); i++) await p.waitForTimeout(250);
  check(!(await ovOpen(p)), "spillet starter for alle, når status bliver running");
  check(await p.evaluate(() => window.__sj.M.on && window.__sj.S.round === 1), "runde 1 i fælles tilstand");
  // andre spillere på gulvet: en elev og computerspillere tæt på
  const me0 = await p.evaluate(() => ({x: window.__sj.S.me.x, y: window.__sj.S.me.y}));
  await p.evaluate(m => { window.__mock.emit("pos", {pid: "p2", x: m.x + 3, y: m.y, r: 1}); window.__mock.emit("bots", {r: 1, list: [{pid: "b1", x: m.x - 3, y: m.y}, {pid: "b2", x: m.x, y: m.y + 3}]}); window.__mock.emit("pos", {pid: "p9", x: m.x + 1, y: m.y + 1, r: 3}); }, me0);
  await p.waitForTimeout(3000);
  const sentPos = await p.evaluate(() => window.__mock.st.sent.filter(s => s.event === "pos").length);
  check(sentPos >= 1, "egen position sendes via broadcast (" + sentPos + " gange)");
  await p.keyboard.down("ArrowRight"); await p.waitForTimeout(500); await p.keyboard.up("ArrowRight");
  const sentPos2 = await p.evaluate(() => window.__mock.st.sent.filter(s => s.event === "pos").length);
  check(sentPos2 - sentPos >= 2, "flere positioner sendes, mens man går (" + (sentPos2 - sentPos) + " på 0,5 s)");
  const vis = await p.evaluate(() => [...window.__sj.M.others.values()].filter(o => o.r === window.__sj.S.round).map(o => o.pid).sort().join(","));
  check(vis === "b1,b2,p2", "andre på samme runde vises, spiller på anden runde skjult (" + vis + ")");
  const hs = await p.$eval("#hs", e => e.innerText);
  check(/Stormugle-42/.test(hs) && /computer/.test(hs), "highscore viser kaldenavne og computer-mærke");
  await p.screenshot({path: SHOTS + "/03_gulv.png"});

  // quest via E ved en klods
  await p.evaluate(() => { const s = window.__sj.stations[0]; const S = window.__sj.S; S.me.x = s.x + .5; S.me.y = s.y + 1.5; });
  if (await ovOpen(p)) await drive(p, /^$/, 40); // fx en dystmester i højt græs
  await p.waitForTimeout(200); await p.keyboard.press("KeyE"); await p.waitForTimeout(300);
  t = await mdText(p);
  if (!/Quest/.test(t)) log("DEBUG", t, await p.evaluate(() => JSON.stringify({busy: window.__sj.S.busy, me: window.__sj.S.me, st: window.__sj.stations[0], ov: !document.getElementById("ov").hidden})));
  check(/Quest/.test(t) && /Start/.test(t), "E ved ?-klods viser quest-kort med navn, forklaring og Start");
  await p.screenshot({path: SHOTS + "/04_questkort.png"});
  await p.click("#ok2"); await p.waitForTimeout(200);

  // alle seks quests
  for (const [i, id] of ["guld", "krypto", "fisk", "race", "taarn", "cafe"].entries()) {
    const before = await pts(p);
    if (id === "guld") await p.evaluate(() => window.__sj.S.forceChest = "steal");
    await p.evaluate(([i, id]) => window.__sj.quest(window.__sj.stations[i + 1], id), [i, id]);
    await p.waitForTimeout(150); await p.click("#ok1");
    let shot = false;
    t = await (async () => { for (let k = 0; k < (id === "race" ? 400 : 120); k++) { const x = await mdText(p); if (/Questen er slut/.test(x)) return x; if (!shot && (await p.$(id === "guld" ? ".chests" : ".q"))) { await p.screenshot({path: SHOTS + "/05_quest_" + id + ".png"}); shot = true; } const r = await step(p, id === "guld" || id === "krypto" ? 1 : .8); await p.waitForTimeout(r ? 100 : 300); } return mdText(p); })();
    await p.evaluate(() => window.__sj.S.forceChest = null);
    await p.waitForTimeout(400);
    const after = await pts(p);
    check(/Questen er slut/.test(t) && /Klodsen gemte på/.test(t), "quest " + id + " gennemført, point " + before + " → " + after + " (" + t.replace(/\s+/g, " ").match(/(fik|gav|Du [a-zæøå]+)[^.]*\./)?.[0] + ")");
    if (id === "guld") { const st = await p.evaluate(() => window.__mock.st.calls.filter(c => c[0] === "game_steal").length); check(st >= 1, "Guldjagt: Stjæl 25 % kaldte game_steal (" + st + ")"); }
    if (id === "krypto") { const st = await p.evaluate(() => window.__mock.st.calls.filter(c => c[0] === "game_steal" && c[1].p_pct === 15).length); check(st === 1, "Kryptohack: rigtigt kodeord stjal 15 %"); }
    await p.click("#ok1"); await p.waitForTimeout(150);
  }
  check(await p.evaluate(() => window.__mock.st.calls.some(c => c[0] === "game_points")), "point sendes med game_points");
  // byt via kiste
  await p.evaluate(() => { window.__mock.st.players.find(x => x.pid === "p2").points = 5000; window.__sj.S.forceChest = "swap"; });
  await p.waitForTimeout(2800);
  await p.evaluate(() => window.__sj.quest(window.__sj.stations[8], "guld")); await p.waitForTimeout(150); await p.click("#ok1");
  t = await drive(p, /\sQuesten er slut/, 120, 1);
  const sw = await p.evaluate(() => window.__mock.st.calls.filter(c => c[0] === "game_swap").length);
  check(sw >= 1, "Guldjagt: Byt kaldte game_swap (" + sw + ")");
  await p.evaluate(() => window.__sj.S.forceChest = null);
  await p.click("#ok1"); await p.waitForTimeout(300);

  // udfordring: jeg udfordrer en elev
  log(" udfordringer");
  await p.evaluate(() => { const J = window.__sj, S = J.S; for (let k = 0; k < 500; k++) { const f = J.freeSpot(); if (J.stations.every(st => J.dist(f, {x: st.x + .5, y: st.y + .5}) > 3)) { S.me.x = f.x; S.me.y = f.y; break; } } });
  await p.evaluate(() => { const S = window.__sj.S; const o = window.__sj.M.others.get("p2"); window.__mock.emit("pos", {pid: "p2", x: S.me.x + .8, y: S.me.y, r: S.round}); o.x = S.me.x + .8; o.y = S.me.y; });
  await p.waitForTimeout(300); await p.keyboard.press("KeyE"); await p.waitForTimeout(300);
  t = await mdText(p);
  const ch = await p.evaluate(() => window.__mock.st.sent.filter(s => s.event === "challenge").pop());
  check(/Venter på, at Stormugle-42 svarer/.test(t) && ch && ch.payload.to === "p2", "E ved elev sender challenge-broadcast");
  await p.evaluate(d => window.__mock.emit("challenge_reply", {duel: d, from: "p2", to: "me", ok: true}), ch.payload.duel);
  t = await drive(p, /Venter på Stormugle|Udfordring\s+Du (vandt|tabte)!?|Udfordring\s+Uafgjort/, 40);
  t = await waitFor(p, /Du vandt|Du tabte|Uafgjort/, 12000);
  check(/Du vandt|Du tabte|Uafgjort/.test(t), "duel mod elev afgjort via game_duel_status (" + t.split("\n")[1] + ")");
  await p.screenshot({path: SHOTS + "/06_duel_resultat.png"});
  await p.click("#ok1"); await p.waitForTimeout(200);
  // samme par: 60 s pause
  await p.keyboard.press("KeyE"); await p.waitForTimeout(300);
  check(!(await ovOpen(p)), "samme par kan ikke udfordre igen inden for 60 sek.");
  // en elev udfordrer mig → nej tak
  await p.evaluate(() => window.__mock.emit("challenge", {duel: "d-x", from: "p3", to: "me", bane: "F2"}));
  await p.waitForTimeout(300); t = await mdText(p);
  check(/udfordrer dig/.test(t) && /Nej tak/.test(t), "indkommende udfordring viser Tag imod / Nej tak");
  await p.screenshot({path: SHOTS + "/07_udfordret.png"});
  await p.click("#ok2"); await p.waitForTimeout(400);
  check(await p.evaluate(() => window.__mock.st.calls.some(c => c[0] === "game_decline" && c[1].p_from === "p3")), "Nej tak kalder game_decline");
  // en elev udfordrer mig → tag imod
  await p.evaluate(() => window.__mock.emit("challenge", {duel: "d-y", from: "p4", to: "me", bane: "SPR"}));
  await p.waitForTimeout(300); await p.click("#ok1");
  t = await drive(p, /Udfordring\s+(Du vandt|Du tabte|Uafgjort)/, 60);
  check(/Du vandt|Du tabte|Uafgjort/.test(t), "accepteret udfordring spillet og afgjort");
  await p.click("#ok1"); await p.waitForTimeout(200);
  // mod computer
  await p.evaluate(() => { const S = window.__sj.S; const o = window.__sj.M.others.get("b1"); window.__mock.emit("bots", {r: S.round, list: [{pid: "b1", x: S.me.x - .8, y: S.me.y}]}); o.x = S.me.x - .8; o.y = S.me.y; window.__sj.M.duelCool = {}; window.__sj.M.others.get("p2").x = 2; window.__sj.M.others.get("p2").tx = 2; });
  await p.waitForTimeout(200); await p.keyboard.press("KeyE"); await p.waitForTimeout(300);
  t = await mdText(p);
  check(/Computer-Ugle/.test(t), "E ved computerspiller starter udfordring");
  await p.click("#ok1");
  t = await drive(p, /Udfordring\s+(Du vandt|Du tabte|Uafgjort)/, 40);
  const bc = await p.evaluate(() => window.__mock.st.calls.find(c => c[0] === "game_duel_submit" && c[1].p_other_bot_correct != null));
  check(!!bc && /Du vandt|Du tabte|Uafgjort/.test(t), "computer-duel afgjort med det samme (p_other_bot_correct=" + (bc && bc[1].p_other_bot_correct) + ")");
  await p.click("#ok1"); await p.waitForTimeout(200);
  // tyveri mod mig → toast + hændelse
  await p.evaluate(() => { const st = window.__mock.st; st.events.push({id: 999, kind: "stjal", actor: "Computer-Ræv", target: st.players.find(q => q.pid === "me").alias, amount: 12}); });
  let toastTxt = null;
  for (let i = 0; i < 40 && !/stjal 12/.test(toastTxt || ""); i++) { await p.waitForTimeout(150); toastTxt = await p.evaluate(() => window.__sj.S.banner && window.__sj.S.banner.txt); }
  check(/Computer-Ræv stjal 12 point fra dig/.test(toastTxt || ""), "toast når eleven selv er mål (" + toastTxt + ")");
  const mineFeed = await p.evaluate(() => (window.__sj.M.feed || []).find(f => f.me));
  check(mineFeed && /fra dig/.test(mineFeed.txt), "hændelse med serverens format (kaldenavne, 'stjal') vises som 'fra dig'");
  await p.screenshot({path: SHOTS + "/08_toast.png"});

  // arena efter runde 1 – tidspunkterne hentes fra spillets egen tidsplan (timeline)
  log(" arena og finale (fast ur)");
  const TL = await p.evaluate(() => timeline(10, 5)); const [S1, S2] = TL.segs;
  log("  tidsplan: " + TL.segs.map(x => Math.round(x.floorEnd) + "/" + Math.round(x.arenaEnd) + "/" + Math.round(x.end)).join(" · "));
  await p.evaluate(t => window.__mock.at(t), S1.floorEnd + 1); 
  t = await waitFor(p, /alle er i arenaen/, 8000);
  check(/alle er i arenaen/.test(t) && !/Start/.test(await p.$eval("#ok1", e => e.textContent).catch(() => "")), "arenaen starter automatisk for alle, uden startknap");
  check(!!(await p.$("#aClock")), "arena-uret vises");
  await p.screenshot({path: SHOTS + "/09_arena.png"});
  t = await drive(p, /Venter på, at uret|Rigtige\s+Tid\s+Point/, 40);
  check(await p.evaluate(() => window.__mock.st.calls.some(c => c[0] === "game_arena_submit" && c[1].p_round === 1)), "game_arena_submit sendt for runde 1");
  check(!!(await p.$("#mCv")), "minispillet vises, mens man venter");
  t = await waitFor(p, /Rigtige\s+Tid\s+Point/, 10000);
  check(/vandt/.test(t) && /starter automatisk/.test(t), "arenaresultat vist, næste runde kommer af sig selv");
  await p.screenshot({path: SHOTS + "/10_arena_resultat.png"});
  await p.evaluate(t => window.__mock.at(t), S1.end + 1); await p.waitForTimeout(3500);
  check(await p.evaluate(() => window.__sj.S.round === 2 && window.__sj.W.name === "Vinterskoven" && window.__sj.S.phase === "floor"), "runde 2 starter automatisk for alle (Vinterskoven)");
  await p.screenshot({path: SHOTS + "/11_runde2.png"});
  // finale – eleven svarer på ét spørgsmål, så lukker uret arenaen
  await p.evaluate(() => { window.__mock.arenaWithoutMe = [{winner: "p2", pot: 30, members: [{pid: "p2", alias: "Stormugle-42", correct: 6, secs: 40, lost: 0}, {pid: "p3", alias: "Gnistlos-31", correct: 2, secs: 50, lost: 10}]}]; });
  await p.evaluate(t => window.__mock.at(t), S2.floorEnd + 1);
  t = await waitFor(p, /afsluttende finale/, 8000);
  check(/afsluttende finale/.test(t), "finalen starter automatisk");
  await step(p); await p.waitForTimeout(400);
  await p.evaluate(t => window.__mock.at(t), S2.arenaEnd + 0.5); await p.waitForTimeout(3500);
  const fsub = await p.evaluate(() => window.__mock.st.calls.find(c => c[0] === "game_arena_submit" && c[1].p_round === 2));
  check(!!fsub && fsub[1].p_correct <= 1, "uret lukker finalen og sender det, eleven nåede (" + (fsub && fsub[1].p_correct) + " rigtige)");
  t = await waitFor(p, /nåede ikke med/, 10000);
  check(/nåede ikke med i finalen/.test(t) && !/Stormugle-42 vandt/.test(t), "afgjort uden eleven: egen besked, ikke en fremmed gruppes resultat");
  t = await waitFor(p, /Spillet er slut/, 16000);   // ingen klik: podiet skal komme af sig selv
  check(/Spillet er slut/.test(t) && /nummer/.test(t), "podiet kommer automatisk efter finalen");
  // læreren fjerner eleven → klar besked i stedet for at hænge
  await p.evaluate(() => { window.__mock.st.players = window.__mock.st.players.filter(q => q.pid !== "me"); window.__sj.M.gid = window.__sj.M.gid || "g1"; });
  await p.evaluate(() => window.__sj.refresh && window.__sj.refresh());
  t = await waitFor(p, /ikke med i spillet/, 4000);
  check(/ikke med i spillet/.test(t), "fjernet elev får besked i stedet for at hænge");
  await p.screenshot({path: SHOTS + "/12_podium.png"});
  check(await p.evaluate(() => window.__mock.st.calls.filter(c => c[0] === "record_answer").length > 20), "record_answer logges stadig");
  check(errs.length === 0, "ingen konsolfejl i elevspillet " + (errs.length ? JSON.stringify(errs.slice(0, 5)) : ""));

  /* ================= GÆST ================= */
  log("GÆST (uden server)");
  const g = await b.newPage({viewport: {width: 1280, height: 860}}); const gerrs = []; watch(g, gerrs);
  await g.addInitScript(() => { Object.defineProperty(window, "supabase", {value: undefined, writable: false}); });
  await g.goto("file://" + SRC + "/index.html"); await g.waitForTimeout(500);
  await g.click("#lg"); await g.waitForTimeout(400);
  check(!(await ovOpen(g)) && await g.evaluate(() => !window.__sj.M.on && window.__sj.S.bots.length === 7), "gæst spiller lokalt med 7 computerspillere");
  await g.evaluate(() => { window.__sj.S.bots[0].safe = 300; window.__sj.S.forceChest = "steal"; window.__sj.quest(window.__sj.stations[0], "guld"); });
  await g.waitForTimeout(100); await g.click("#ok1");
  t = await drive(g, /Questen er slut/, 120, 1);
  check(/Questen er slut/.test(t) && await g.evaluate(() => window.__sj.S.safe > 0), "gæst: Guldjagt med tyveri fra computer virker lokalt (" + await g.evaluate(() => window.__sj.S.safe) + " point)");
  await g.click("#ok1");
  await g.evaluate(() => { window.__sj.S.clock = 0; }); await g.waitForTimeout(500);
  t = await mdText(g);
  check(/Til arenaen/.test(t), "gæst: lokal arena som før");
  await g.screenshot({path: SHOTS + "/13_gaest.png"});
  check(gerrs.length === 0, "ingen konsolfejl som gæst " + (gerrs.length ? JSON.stringify(gerrs.slice(0, 5)) : ""));

  /* ================= VÆRT ================= */
  log("VÆRTSSKÆRM");
  const v = await b.newPage({viewport: {width: 1400, height: 900}}); const verrs = []; watch(v, verrs);
  await v.goto("file://" + DIR + "/_t_vaert.html"); await v.waitForTimeout(600);
  check(await v.$eval("#vSetup", e => !e.hidden), "opsætning vises efter login");
  await v.fill("#nbots", "6"); await v.click("#fSetup button.main"); await v.waitForTimeout(800);
  check(await v.$eval("#vLobby", e => !e.hidden) && (await v.$eval("#lcode", e => e.textContent)) === "482913", "lobby med klassekode");
  check(await v.evaluate(() => window.__mock.st.calls.some(c => c[0] === "host_create_game" && c[1].p_bots === 6)), "host_create_game med 6 computerspillere");
  await v.waitForTimeout(2200);
  check(/Stormugle-42/.test(await v.$eval("#lnames", e => e.innerText)), "lobbyen viser elevernes kaldenavne");
  await v.screenshot({path: SHOTS + "/20_vaert_lobby.png"});
  await v.click("#bStart"); await v.waitForTimeout(1500);
  check(await v.$eval("#vRun", e => !e.hidden), "spillet kører på værtsskærmen");
  await v.evaluate(() => window.__mock.emit("pos", {pid: "me", x: 5, y: 5, r: 1}));
  await v.waitForTimeout(1500);
  const bs = await v.evaluate(() => window.__mock.st.sent.filter(s => s.event === "bots").length);
  check(bs >= 3, "værten sender computerspillernes positioner (" + bs + ")");
  check(/1 *\n?af 3 elever|^1$/.test(await v.$eval("#rOnline", e => e.textContent)), "antal elever online");
  await v.evaluate(() => { window.__vaert.nextPts = 0; window.__vaert.nextSteal = 1; });
  await v.waitForTimeout(800);
  const vc = await v.evaluate(() => window.__mock.st.calls.map(c => c[0]));
  check(vc.includes("host_bot_points"), "host_bot_points kaldes");
  check(vc.includes("host_bot_steal"), "host_bot_steal kaldes (tyveri fra elev over gennemsnit)");
  await v.screenshot({path: SHOTS + "/21_vaert_spil.png"});
  const VT = await v.evaluate(() => timeline(10, 5)).catch(() => null) || {segs: [{arenaEnd: 280.5, end: 292.5}, {arenaEnd: 588, end: 600}]};
  await v.evaluate(t => window.__mock.at(t), VT.segs[0].arenaEnd + 8); await v.waitForTimeout(2500);
  const vc2 = await v.evaluate(() => window.__mock.st.calls.filter(c => /host_(arena_bots|settle_arena)/.test(c[0])).map(c => c[0] + ":" + c[1].p_round + ":" + (c[1].p_pct || "")));
  check(vc2.includes("host_arena_bots:1:") && vc2.includes("host_settle_arena:1:25"), "arena runde 1: bots + afgørelse med 25 % (" + vc2.join(",") + ")");
  await v.screenshot({path: SHOTS + "/22_vaert_arena.png"});
  await v.evaluate(t => window.__mock.at(t), VT.segs[1].arenaEnd + 8); await v.waitForTimeout(2500);
  await v.evaluate(t => window.__mock.at(t), VT.segs[1].end + 3); await v.waitForTimeout(2500);
  const vc3 = await v.evaluate(() => window.__mock.st.calls.filter(c => /host_(settle_arena|end)/.test(c[0])).map(c => c[0] + ":" + (c[1].p_round || "") + ":" + (c[1].p_pct || "")));
  check(vc3.includes("host_settle_arena:2:50") && vc3.includes("host_end::"), "finale afgjort med 50 % og host_end kaldt (" + vc3.join(",") + ")");
  check(await v.$eval("#vEnd", e => !e.hidden), "podium på værtsskærmen");
  await v.screenshot({path: SHOTS + "/23_vaert_podium.png"});
  check(verrs.length === 0, "ingen konsolfejl på værtsskærmen " + (verrs.length ? JSON.stringify(verrs.slice(0, 5)) : ""));

  /* lærerside: link til værtsskærmen */
  const l = await b.newPage(); const lerrs = []; watch(l, lerrs);
  fs.writeFileSync(DIR + "/_t_laerer.html", fs.readFileSync(SRC + "/laerer.html", "utf8").replace(CDN, '<script src="mock_game.js"></script>'));
  await l.goto("file://" + DIR + "/_t_laerer.html"); await l.waitForTimeout(800);
  check(await l.$eval("#playLink", e => !e.hidden && e.getAttribute("href") === "vaert.html"), "lærersiden har knappen Start et spil → vaert.html");
  const rep = await l.$eval("#rep", e => e.innerText).catch(() => "");
  check(/Arbejd videre med/.test(rep) && /Nutids-r/.test(rep) && /Grammatip: søg efter/.test(rep), "opsamling viser fokusområder med Grammatip-emne");
  check(/Hold til Grammatip/.test(rep) && /Elevprofiler/.test(rep), "opsamling viser hold og elevprofiler");
  await l.$eval("#repCard", e => e.scrollIntoView()); await l.screenshot({path: SHOTS + "/30_opsamling.png", fullPage: true});

  for (const [navn, pg] of [["elevspil", p], ["værtsskærm", v], ["lærerside", l]]) {
    const se = await pg.evaluate(() => (window.__mock && window.__mock.sigErr) || []).catch(() => []);
    check(!se.length, navn + ": alle serverkald har de rigtige felter " + se.join(" | "));
  }
  await b.close();
  for (const f of ["_t_index.html", "_t_vaert.html", "_t_laerer.html"]) fs.unlinkSync(DIR + "/" + f);
  log(fails ? "\n" + fails + " FEJL" : "\nALLE TJEK OK");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
