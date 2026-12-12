/* Jeopardy mod den RIGTIGE Supabase Realtime: tavle + 2 deltagere (kræver internet).
   NODE_PATH=/tmp/pw/node_modules node udvikling/jeopardy/test/test_rigtig_server.js */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../../..");
let fails = 0; const check = (c, m) => { console.log((c ? "  ok  " : "  FEJL ") + m); if (!c) fails++; };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": f.endsWith(".js") ? "text/javascript" : f.endsWith(".css") ? "text/css" : "text/html" }); r.end(d); }); }).listen(8769);
const vent = (p, fn, a) => p.waitForFunction(fn, a, { timeout: 20000 });
(async () => {
  const br = await chromium.launch(); const errs = [];
  const aaben = async sti => { const c = await br.newContext(); const p = await c.newPage(); p.on("pageerror", e => errs.push(e.message)); await p.route(/fonts\./, r => r.abort()); await p.goto("" + (process.env.LIVE ? "https://kolsen14.github.io/laeringsspil/jeopardy/" : "http://localhost:8769/jeopardy/") + "" + sti); await p.waitForFunction(() => window.supabase, null, { timeout: 20000 }); return p; };
  const h = await aaben("tavle.html?test=1");
  await h.click("#bOpret"); await h.waitForSelector("#lobby:not([hidden])"); const kode = (await h.textContent("#kode")).trim();
  const a = await aaben("?test=1"), b = await aaben("?test=1");
  for (const [p, n] of [[a, "Hold A"], [b, "Hold B"]]) { await p.fill("#kode", kode); await p.fill("#navn", n); await p.click("#bDeltag"); }
  await vent(h, () => __V.H.delt.length === 2).catch(() => {});
  check(await h.evaluate(() => __V.H.delt.length === 2), "begge hold er i lobbyen (kode " + kode + ")");
  await h.click("#bStart"); await vent(a, () => __S.D.st && __S.D.st.fase === "tavle");
  const ida = await a.evaluate(() => __S.D.id);
  await h.evaluate(id => { __V.H.vaelger = id; __V.udsend(); }, ida);
  const p1 = await h.evaluate(() => { const r = __V.H.spil.runder[0]; for (let k = 0; k < 6; k++) for (let i = 0; i < 5; i++) if (!r.kategorier[k].spor[i].dd) return [k, i]; });
  await vent(a, () => !!document.querySelector("#spTavle"));
  await a.click(`#spTavle .felt[data-k="${p1[0]}"][data-r="${p1[1]}"]`);
  await vent(h, () => __V.H.fase === "laes"); check(true, "valg fra deltager når tavlen");
  await vent(b, () => __S.D.st.fase === "buzz"); await b.click("#buzzer");
  await vent(h, () => __V.H.fase === "svar"); check(await h.evaluate(() => __V.H.delt.find(d => d.navn === "Hold B").id === __V.H.svarer), "buzz fra Hold B når tavlen");
  const rigtigt = await h.evaluate(p => __V.H.spil.runder[0].kategorier[p[0]].spor[p[1]].svar[0], p1);
  await vent(b, () => !!document.querySelector("#svarInd")); await b.fill("#svarInd", rigtigt); await b.press("#svarInd", "Enter");
  await vent(h, () => __V.H.fase === "vis");
  check(await h.evaluate(() => __V.H.delt.find(d => d.navn === "Hold B").point > 0), "rigtigt svar giver point");
  await vent(a, () => __S.D.st.fase === "vis"); check(true, "resultatet når ud til deltagerne");
  check(errs.length === 0, "ingen JS-fejl " + errs.join(" | "));
  console.log(fails ? fails + " FEJL" : "ALT OK"); await br.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
