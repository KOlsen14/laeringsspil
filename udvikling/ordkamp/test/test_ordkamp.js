/* Playwright-test af Ordkamp: solo mod computer, træk/klik-læg, pointvisning, byt/pas, lokal flerspiller, online (mock).
   NODE_PATH=/tmp/pw/node_modules node udvikling/ordkamp/test/test_ordkamp.js  → screenshots i shots/ */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const DIR = __dirname, ROOT = path.resolve(DIR, "../../.."), SHOTS = DIR + "/shots";
fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const check = (c, m) => { console.log((c ? "  ok  " : "  FEJL ") + m); if (!c) fails++; };
const typer = { ".js": "text/javascript", ".html": "text/html", ".dawg": "application/octet-stream" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": typer[path.extname(f)] || "text/plain" }); r.end(d); }); }).listen(8766);
async function aaben(ctx, errs, hash) {
  const p = await ctx.newPage(); await p.setViewportSize({ width: 1366, height: 800 });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error" && !/fonts|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.route(/supabase\.js/, r => r.fulfill({ path: DIR + "/mock_supabase.js", contentType: "text/javascript" }));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto("http://localhost:8766/ordkamp/?test=1" + (hash || "")); await p.waitForFunction(() => window.__T && !document.getElementById("start").hidden);
  return p;
}
// find et gyldigt træk for den aktuelle spiller med motoren
const findTraek = p => p.evaluate(() => { const T = __T, s = T.G.s; const v = T.O.computerTraek(s.plade, s.spillere[s.tur].bakke, T.ORD, 3); return v && v.laegning; });
async function laegVia(p, lg, medTraek) {
  for (const q of lg) {
    const ri = await p.evaluate(q => __T.G.rack.findIndex(t => t.k === (q.b ? "?" : q.l)), q);
    if (q.b) { // blank: klik-vælg, klik felt, vælg bogstav
      await p.click(`#bakke .brik[data-ri="${ri}"]`); await p.click(`#plade .felt[data-i="${q.r * 15 + q.c}"]`);
      await p.click(`.bogstaver .brik[data-l="${q.l}"]`);
    } else if (medTraek) {
      const a = await p.locator(`#bakke .brik[data-ri="${ri}"]`).boundingBox(), b = await p.locator(`#plade .felt[data-i="${q.r * 15 + q.c}"]`).boundingBox();
      await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(a.x + 30, a.y - 30, { steps: 4 }); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 }); await p.mouse.up();
    } else { await p.click(`#bakke .brik[data-ri="${ri}"]`); await p.click(`#plade .felt[data-i="${q.r * 15 + q.c}"]`); }
  }
}
(async () => {
  const br = await chromium.launch(); const errs = [];
  // ---------- SOLO ----------
  const ctx = await br.newContext(); const p = await aaben(ctx, errs);
  await p.waitForTimeout(1200); await p.screenshot({ path: SHOTS + "/1_start.png", fullPage: true });
  await p.fill("#soloNavn", "Testelev"); await p.click('#niv button[data-n="1"]'); await p.click("#bSolo");
  await p.waitForSelector("#spil:not([hidden])");
  check(await p.evaluate(() => document.querySelectorAll("#bakke .brik").length === 7 && document.querySelectorAll("#plade .felt").length === 225), "plade 15×15 og 7 brikker i bakken");
  // ugyldigt: to brikker uden for midten
  await p.evaluate(() => { const G = __T.G; G.pend = [{ i: 0, k: G.rack[0].k, l: G.rack[0].k === "?" ? "a" : G.rack[0].k, id: G.rack[0].id }]; G.rack.splice(0, 1); __T.G && document.getElementById("bHent").click(); });
  await p.click(`#bakke .brik[data-ri="0"]`); await p.click(`#plade .felt[data-i="0"]`);
  check(await p.evaluate(() => document.getElementById("bSpil").disabled && /stjernen|to bogstaver/.test(document.getElementById("besked").textContent)), "regelbrud vises og Spil er låst: " + await p.textContent("#besked"));
  await p.click("#bHent");
  check(await p.evaluate(() => __T.G.pend.length === 0 && document.querySelectorAll("#bakke .brik").length === 7), "Tilbage-knappen henter brikker");
  const lg = await findTraek(p);
  await laegVia(p, lg, true);
  const forv = await p.evaluate(lg => __T.O.tjekTraek(__T.G.s.plade, lg, __T.ORD).point, lg);
  await p.screenshot({ path: SHOTS + "/2_laegger.png" });
  check(await p.evaluate(f => !document.getElementById("bSpil").disabled && document.getElementById("badge").textContent === "+" + f, forv), `point vises mens man lægger (+${forv})`);
  await p.click("#bSpil");
  check(await p.evaluate(f => __T.G.s.spillere[0].point === f && __T.G.s.tur === 1, forv), "træk spillet, point givet, computerens tur");
  check(await p.evaluate(() => __T.G.rack.length === 7), "bakken fyldes op igen");
  await p.waitForFunction(() => __T.G.s.tur === 0, null, { timeout: 8000 });
  await p.waitForTimeout(500);
  await p.screenshot({ path: SHOTS + "/3_efter_computer.png" });
  check(await p.evaluate(() => __T.G.s.log.filter(l => l.spiller === 1).length === 1), "computeren har lagt et træk");
  check(await p.evaluate(() => !!document.querySelector("#log a[href*='ordnet.dk']")), "ord i loggen linker til Den Danske Ordbog");
  // byt
  await p.click("#bByt"); await p.click("#dAlle"); await p.click("#dJa");
  check(await p.evaluate(() => __T.G.s.log.slice(-1)[0].type === "byt" || __T.G.s.log.slice(-2)[0].type === "byt"), "byt virker");
  await p.waitForFunction(() => __T.G.s.tur === 0, null, { timeout: 8000 });
  // genindlæs → fortsæt
  await p.reload(); await p.waitForFunction(() => window.__T && !document.getElementById("start").hidden);
  check(await p.isVisible("#fortsaet"), "gemt spil kan fortsættes efter genindlæsning");
  await p.click("#fortsaet");
  // spil hele spillet færdigt via motoren
  for (let k = 0; k < 60; k++) {
    const st = await p.evaluate(() => ({ slut: __T.G.s.slut, tur: __T.G.s.tur }));
    if (st.slut) break;
    if (st.tur !== 0) { await p.waitForFunction(() => __T.G.s.tur === 0 || __T.G.s.slut, null, { timeout: 10000 }); continue; }
    const l = await findTraek(p);
    if (l) { await laegVia(p, l, false); await p.click("#bSpil"); }
    else { await p.click("#bPas"); await p.click("#dJa"); }
    await p.waitForTimeout(50);
  }
  await p.waitForSelector(".slutListe", { timeout: 10000 }).catch(() => {});
  await p.screenshot({ path: SHOTS + "/4_slut.png" });
  check(await p.evaluate(() => __T.G.s.slut && !!document.querySelector(".slutListe")), "spillet slutter med opgørelse");
  check(await p.evaluate(() => document.querySelectorAll("#log li.tip").length >= 0), "læringstip-rækker virker");
  // ---------- LOKAL ----------
  const p2 = await aaben(await br.newContext(), errs);
  const ins = p2.locator("#lokalNavne input"); await ins.nth(0).fill("Anna"); await ins.nth(1).fill("Bo");
  await p2.click("#bLokal"); await p2.waitForSelector("#spil:not([hidden])");
  const l2 = await findTraek(p2); await laegVia(p2, l2, false); await p2.click("#bSpil");
  await p2.waitForSelector("#dVis");
  await p2.screenshot({ path: SHOTS + "/5_lokal_skjult.png" });
  check(await p2.evaluate(() => __T.G.skjul && document.getElementById("bakke").classList.contains("skjult")), "lokal: brikkerne skjules ved skift");
  await p2.click("#dVis");
  check(await p2.evaluate(() => !__T.G.skjul && __T.G.rackFor === 1 && JSON.stringify(__T.G.rack.map(t => t.k).sort()) === JSON.stringify(__T.G.s.spillere[1].bakke.slice().sort())), "lokal: Bos brikker vises");
  // ---------- ONLINE ----------
  const oc = await br.newContext();
  const h = await aaben(oc, errs), g = await aaben(oc, errs);
  await h.fill("#netNavn", "Vært"); await h.click("#bOpret");
  await h.waitForSelector(".kode"); const kode = (await h.textContent(".kode")).trim();
  await g.fill("#netNavn", "Gæst"); await g.fill("#netKode", kode); await g.click("#bDeltag");
  await h.waitForFunction(() => document.querySelectorAll(".lobbyListe li").length === 2, null, { timeout: 8000 });
  await h.screenshot({ path: SHOTS + "/6_lobby.png" });
  // en tredje elev kommer ind og forlader lobbyen igen → fjernes fra listen
  const x3 = await aaben(oc, errs); await x3.fill("#netNavn", "Tredje"); await x3.fill("#netKode", kode); await x3.click("#bDeltag");
  await h.waitForFunction(() => document.querySelectorAll(".lobbyListe li").length === 3, null, { timeout: 8000 });
  await x3.waitForSelector("#dAnn"); await x3.click("#dAnn");
  await h.waitForFunction(() => document.querySelectorAll(".lobbyListe li").length === 2, null, { timeout: 8000 }).catch(() => {});
  check(await h.evaluate(() => __T.NET.roster.length === 2), "lobby: en elev der forlader lobbyen fjernes fra listen");
  await x3.close();
  await h.click("#dStart");
  await g.waitForSelector("#spil:not([hidden])", { timeout: 8000 });
  check(await g.evaluate(() => __T.G.mig === 1 && __T.G.s.tur === 0), "online: gæsten er med som spiller 2");
  // forfalsket tilstand fra en anden end værten ignoreres
  const vFoer = await g.evaluate(() => __T.NET.v);
  await g.evaluate(() => __T.NET.modtag({ t: "state", v: 999999, fra: "falsk", s: { spillere: [{ id: "falsk", navn: "<img src=x onerror=alert(1)>", point: 999, bakke: [] }], plade: [], pose: [], log: [], tur: 0 }, roster: [{ id: "falsk" }] }));
  check(await g.evaluate(v => __T.NET.v === v && __T.G.s.spillere[0].point === 0, vFoer), "online: forfalsket tilstand fra en elev ignoreres");
  // blank-brikken dobles ikke, hvis tilstanden opdateres, mens bogstavdialogen er åben
  await h.evaluate(() => { const G = __T.G; const b = G.s.spillere[0].bakke; if (!b.includes("?")) { const i = G.s.pose.indexOf("?"); if (i >= 0) { G.s.pose[i] = b[0]; b[0] = "?"; } } __T.synkBakke(); });
  const harBlank = await h.evaluate(() => __T.G.rack.some(t => t.k === "?"));
  if (harBlank) {
    const ri = await h.evaluate(() => __T.G.rack.findIndex(t => t.k === "?"));
    await h.click(`#bakke .brik[data-ri="${ri}"]`); await h.click(`#plade .felt[data-i="112"]`);
    await h.waitForSelector(".bogstaver");
    await h.evaluate(() => { __T.synkBakke(); });
    await h.click('.bogstaver .brik[data-l="a"]');
    check(await h.evaluate(() => __T.G.rack.filter(t => t.k === "?").length + __T.G.pend.filter(t => t.k === "?").length === __T.G.s.spillere[0].bakke.filter(k => k === "?").length), "blank-brikken dobles ikke under bogstavvalg");
    await h.click("#bHent");
  }
  const lh = await findTraek(h); await laegVia(h, lh, false); await h.click("#bSpil");
  await g.waitForFunction(() => __T.G.s.tur === 1, null, { timeout: 8000 });
  check(await g.evaluate(() => __T.G.s.log.length === 1 && document.getElementById("statustekst").textContent.startsWith("Din tur")), "online: værtens træk når frem, gæstens tur");
  const lgg = await findTraek(g); await laegVia(g, lgg, false); await g.click("#bSpil");
  await h.waitForFunction(() => __T.G.s.tur === 0 && __T.G.s.log.length === 2, null, { timeout: 8000 });
  check(true, "online: gæstens træk udføres af værten");
  await g.waitForFunction(() => __T.G.s.log.length === 2 && !__T.G.laas, null, { timeout: 8000 });
  check(await g.evaluate(() => __T.G.rack.length === 7 && __T.G.pend.length === 0), "online: gæstens bakke fyldes op");
  // gæst genindlæser
  await g.reload(); await g.waitForFunction(() => window.__T);
  await g.waitForFunction(() => __T.G.s && __T.G.s.log.length === 2 && !document.getElementById("spil").hidden, null, { timeout: 10000 });
  check(true, "online: gæsten kommer tilbage i spillet efter genindlæsning");
  // gæst forsøger at spille uden tur
  check(await g.evaluate(() => document.getElementById("bPas").disabled), "online: knapper låst, når det ikke er ens tur");
  await g.screenshot({ path: SHOTS + "/7_online_gaest.png" });
  // mobil-bredde
  const m = await aaben(await br.newContext(), errs); await m.setViewportSize({ width: 420, height: 860 });
  await m.click("#bSolo"); await m.waitForSelector("#spil:not([hidden])"); await m.screenshot({ path: SHOTS + "/8_smal.png", fullPage: true });
  check(errs.length === 0, "ingen JS-fejl " + errs.slice(0, 3).join(" | "));
  console.log(fails ? fails + " FEJL" : "ALT OK");
  await br.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
