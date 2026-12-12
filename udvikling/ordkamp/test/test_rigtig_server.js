/* Ordkamp online mod den RIGTIGE Supabase Realtime (kun broadcast, ingen database): vært + gæst i hver sin browser.
   NODE_PATH=/tmp/pw/node_modules node udvikling/ordkamp/test/test_rigtig_server.js  (kræver internet) */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../../..");
let fails = 0; const check = (c, m) => { console.log((c ? "  ok  " : "  FEJL ") + m); if (!c) fails++; };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": f.endsWith(".js") ? "text/javascript" : f.endsWith(".html") ? "text/html" : "application/octet-stream" }); r.end(d); }); }).listen(8767);
(async () => {
  const br = await chromium.launch(); const errs = [];
  const aaben = async () => { const c = await br.newContext(); const p = await c.newPage(); p.on("pageerror", e => errs.push(e.message)); await p.route(/fonts\./, r => r.abort()); await p.goto("http://localhost:8767/ordkamp/?test=1"); await p.waitForFunction(() => window.__T && window.supabase && !document.getElementById("start").hidden, null, { timeout: 20000 }); return p; };
  const h = await aaben(), g = await aaben();
  await h.fill("#netNavn", "Vært"); await h.click("#bOpret"); await h.waitForSelector(".kode");
  const kode = (await h.textContent(".kode")).trim();
  await g.fill("#netNavn", "Gæst"); await g.fill("#netKode", kode); await g.click("#bDeltag");
  await h.waitForFunction(() => document.querySelectorAll(".lobbyListe li").length === 2, null, { timeout: 15000 }).catch(() => {});
  check(await h.evaluate(() => document.querySelectorAll(".lobbyListe li").length === 2), "gæsten dukker op i værtens lobby (kode " + kode + ")");
  await h.click("#dStart");
  await g.waitForSelector("#spil:not([hidden])", { timeout: 15000 }).catch(() => {});
  check(await g.evaluate(() => __T.G.mig === 1), "spillet starter hos gæsten");
  for (let k = 0; k < 4; k++) {
    const p = k % 2 ? g : h;
    const lg = await p.evaluate(() => { const T = __T, s = T.G.s; const v = T.O.computerTraek(s.plade, s.spillere[s.tur].bakke, T.ORD, 2, null); return v && v.laegning; });
    await p.evaluate(lg => { const G = __T.G; G.pend = lg.map(q => { const j = G.rack.findIndex(t => t.k === (q.b ? "?" : q.l)); const t = G.rack.splice(j, 1)[0]; return { i: q.r * 15 + q.c, k: t.k, l: q.l, id: t.id }; }); document.getElementById("bHent"); }, lg);
    await p.evaluate(() => { __T.G.valgt = null; }); await p.click("#bHent").catch(() => {});
    // læg via motoren direkte (UI-lægning er testet i test_ordkamp.js)
    await p.evaluate(lg => __T.udfoerMit({ type: "laeg", laegning: lg }), lg);
    await h.waitForFunction(n => __T.G.s.log.length === n, k + 1, { timeout: 15000 }).catch(() => {});
    await g.waitForFunction(n => __T.G.s.log.length === n, k + 1, { timeout: 15000 }).catch(() => {});
    check(await h.evaluate(n => __T.G.s.log.length === n, k + 1) && await g.evaluate(n => __T.G.s.log.length === n, k + 1), `træk ${k + 1} (${k % 2 ? "gæst" : "vært"}) er ens hos begge`);
  }
  await g.waitForTimeout(1500); const ph = await h.evaluate(() => __T.G.s.plade.map(x => x ? x.l + (x.b ? "?" : "") : ".").join("")), pg = await g.evaluate(() => __T.G.s.plade.map(x => x ? x.l + (x.b ? "?" : "") : ".").join("")); const ens = ph === pg; if (!ens) console.log(ph.slice(0, 400), "\n", pg.slice(0, 400), await h.evaluate(() => [__T.G.s.traekNr, __T.NET.v]), await g.evaluate(() => [__T.G.s.traekNr, __T.NET.v]));
  check(ens, "pladen er identisk hos vært og gæst");
  check(errs.length === 0, "ingen JS-fejl " + errs.join(" | "));
  console.log(fails ? fails + " FEJL" : "ALT OK"); await br.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
