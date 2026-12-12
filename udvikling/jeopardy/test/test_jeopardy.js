/* Playwright: Jeopardy solo, tavle + 2 deltagere (mock-realtime), Daily Double, ret bedømmelse, finale, genindlæsning, editor.
   NODE_PATH=/tmp/pw/node_modules node udvikling/jeopardy/test/test_jeopardy.js  [REAL_BANK=1 bruger den rigtige bank.js] */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const DIR = __dirname, ROOT = path.resolve(DIR, "../../.."), SHOTS = DIR + "/shots"; fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const check = (c, m) => { console.log((c ? "  ok  " : "  FEJL ") + m); if (!c) fails++; };
const typer = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0].split("#")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": typer[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }).listen(8768);
const URL0 = "http://localhost:8768/jeopardy/";
async function side(ctx, errs, sti) {
  const p = await ctx.newPage(); await p.setViewportSize({ width: 1366, height: 820 });
  p.on("pageerror", e => errs.push(sti + ": " + e.message));
  await p.route(/supabase\.js/, r => r.fulfill({ path: DIR + "/mock_supabase.js", contentType: "text/javascript" }));
  await p.route(/qrcode/, r => r.fulfill({ body: "window.qrcode=function(){return{addData(){},make(){},createSvgTag(){return '<svg width=10 height=10></svg>'}}}", contentType: "text/javascript" }));
  if (!process.env.REAL_BANK) await p.route(/bank\.js/, r => r.fulfill({ path: DIR + "/test_bank.js", contentType: "text/javascript" }));
  await p.route(/fonts\./, r => r.abort());
  await p.goto(URL0 + sti); return p;
}
const vent = (p, fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 12000 });
(async () => {
  const br = await chromium.launch(); const errs = [];
  // ---------- SOLO ----------
  const ctx = await br.newContext(); const s = await side(ctx, errs, "?test=1");
  await s.waitForFunction(() => window.__S); await s.screenshot({ path: SHOTS + "/1_start.png", fullPage: true });
  await s.click("#bSolo"); await s.waitForSelector("#solo:not([hidden])");
  check(await s.evaluate(() => document.querySelectorAll("#soloTavle .kat").length === 6 && document.querySelectorAll("#soloTavle .felt").length === 30), "solo: tavle med 6 kategorier × 5 felter");
  // vælg et ikke-DD felt og svar rigtigt (med spørgeform og én tastefejl)
  // vælg et spor, hvor én tastefejl skal godtages: langt svar uden tal, ikke stavekategori
  const pos = await s.evaluate(() => { const r = __S.S.spil.runder[0]; let reserve = null; for (let k = 0; k < 6; k++) for (let i = 0; i < 5; i++) { const x = r.kategorier[k].spor[i]; if (x.dd) continue; reserve = reserve || [k, i]; if (!x.eksakt && x.svar[0].length >= 7 && !/\d/.test(x.svar[0]) && !/^[A-ZÆØÅ]/.test(x.svar[0])) return [k, i]; } return reserve; });
  await s.click(`#soloTavle .felt[data-k="${pos[0]}"][data-r="${pos[1]}"]`);
  await s.waitForSelector("#svarInd");
  await s.screenshot({ path: SHOTS + "/2_solo_spor.png" });
  const svar = await s.evaluate(p => __S.S.spil.runder[0].kategorier[p[0]].spor[p[1]].svar[0], pos);
  const medFejl = svar.length >= 7 && !/\d/.test(svar) ? svar.slice(0, -2) + svar.slice(-1) : svar;
  await s.fill("#svarInd", "Hvad er " + medFejl + "?"); await s.press("#svarInd", "Enter");
  const v1 = await s.evaluate(p => __S.S.spil.runder[0].kategorier[p[0]].spor[p[1]].v, pos);
  check(await s.evaluate(v => __S.S.point === v && document.querySelector(".resultat.ok"), v1), "solo: rigtigt svar med spørgeform og tastefejl giver point");
  await s.click("#bVidere");
  // forkert svar → minus, "Jeg havde ret" → godkendt
  const pos2 = await s.evaluate(() => { const r = __S.S.spil.runder[0]; for (let k = 0; k < 6; k++) for (let i = 0; i < 5; i++) { const x = r.kategorier[k].spor[i]; if (!x.dd && !x.brugt) return [k, i]; } });
  await s.click(`#soloTavle .felt[data-k="${pos2[0]}"][data-r="${pos2[1]}"]`); await s.waitForSelector("#svarInd");
  await s.fill("#svarInd", "noget helt forkert"); await s.click("#svarOk");
  const v2 = await s.evaluate(p => __S.S.spil.runder[0].kategorier[p[0]].spor[p[1]].v, pos2);
  check(await s.evaluate(x => __S.S.point === x, v1 - v2), "solo: forkert svar trækker point fra");
  await s.click("#bRet");
  check(await s.evaluate(x => __S.S.point === x, v1 + v2), "solo: »Jeg havde ret« retter pointene");
  await s.click("#bVidere");
  // Daily Double
  const dd = await s.evaluate(() => { const r = __S.S.spil.runder[0]; for (let k = 0; k < 6; k++) for (let i = 0; i < 5; i++) if (r.kategorier[k].spor[i].dd) return [k, i]; });
  await s.click(`#soloTavle .felt[data-k="${dd[0]}"][data-r="${dd[1]}"]`); await s.waitForSelector("#ddBud");
  await s.screenshot({ path: SHOTS + "/3_solo_dd.png" });
  await s.fill("#ddBud", "300"); await s.click("#ddOk"); await s.waitForSelector("#svarInd");
  const ddSvar = await s.evaluate(p => __S.S.spil.runder[0].kategorier[p[0]].spor[p[1]].svar[0], dd);
  await s.fill("#svarInd", ddSvar); await s.press("#svarInd", "Enter");
  check(await s.evaluate(x => __S.S.point === x, v1 + v2 + 300), "solo: Daily Double med bud 300");
  await s.click("#bVidere");
  // spring til finalen
  await s.evaluate(() => { __S.S.spil.runder[0].kategorier.forEach(k => k.spor.forEach(x => x.brugt = true)); });
  const sidst = await s.evaluate(() => { const x = __S.S.spil.runder[0].kategorier[0].spor[0]; x.brugt = false; x.dd = false; return x.svar[0]; });
  await s.click(`#soloTavle .felt[data-k="0"][data-r="0"]`).catch(() => {}); await s.evaluate(() => document.querySelector('#soloTavle .felt[data-k="0"][data-r="0"]') || null);
  await s.evaluate(() => { const el = document.querySelector('#soloTavle .felt[data-k="0"][data-r="0"]'); el.classList.remove("brugt"); el.click(); });
  await s.waitForSelector("#svarInd"); await s.fill("#svarInd", sidst); await s.press("#svarInd", "Enter"); await s.click("#bVidere");
  await s.waitForSelector("#fBud"); await s.fill("#fBud", "100"); await s.click("#fOk"); await s.waitForSelector("#svarInd");
  const fin = await s.evaluate(() => __S.S.spil.finale.svar[0]); const foer = await s.evaluate(() => __S.S.point);
  await s.fill("#svarInd", fin); await s.press("#svarInd", "Enter"); await s.click("#bVidere");
  check(await s.evaluate(x => __S.S.point === x + 100 && !!document.querySelector("#bIgen"), foer), "solo: Final Jeopardy og slutskærm");
  await s.screenshot({ path: SHOTS + "/4_solo_slut.png" });

  // ---------- TAVLE + 2 DELTAGERE ----------
  const oc = await br.newContext();
  const h = await side(oc, errs, "tavle.html?test=1");
  await h.click("#bOpret"); await h.waitForSelector("#lobby:not([hidden])");
  const kode = (await h.textContent("#kode")).trim();
  const a = await side(oc, errs, "?test=1&kode=" + kode), b = await side(oc, errs, "?test=1&kode=" + kode);
  await a.fill("#navn", "Rødt hold"); await a.click("#bDeltag");
  await b.fill("#navn", "Blåt hold"); await b.click("#bDeltag");
  await vent(h, () => __V.H.delt.length === 2);
  await h.screenshot({ path: SHOTS + "/5_lobby.png" });
  check(await a.evaluate(() => document.querySelector("#spMidt h2").textContent.includes("Du er med")), "deltager: lobby-besked");
  await h.click("#bStart");
  await vent(a, () => __S.D.st && __S.D.st.fase === "tavle");
  const ida = await a.evaluate(() => __S.D.id), idb = await b.evaluate(() => __S.D.id);
  await h.evaluate(id => { __V.H.vaelger = id; __V.udsend(); }, ida);
  await vent(a, () => !!document.querySelector("#spTavle"));
  await h.screenshot({ path: SHOTS + "/6_tavle.png" });
  // A vælger et felt (ikke DD) på sin egen skærm
  const p1 = await h.evaluate(() => { const r = __V.H.spil.runder[0]; for (let k = 0; k < 6; k++) for (let i = 0; i < 5; i++) if (!r.kategorier[k].spor[i].dd) return [k, i]; });
  await a.click(`#spTavle .felt[data-k="${p1[0]}"][data-r="${p1[1]}"]`);
  await vent(h, () => __V.H.fase === "laes");
  check(true, "deltager vælger felt på egen skærm → ledetråden vises på tavlen");
  await h.screenshot({ path: SHOTS + "/7_spor.png" });
  // B buzzer for tidligt → spærret kort; derefter i buzz-fasen
  await b.click("#buzzer");
  await vent(h, () => __V.H.fase === "buzz");
  await b.waitForTimeout(700);
  await vent(b, () => __S.D.st.fase === "buzz");
  await b.click("#buzzer");
  await vent(h, id => __V.H.fase === "svar" && __V.H.svarer === id, idb);
  check(true, "buzz: B får ordet");
  await vent(b, () => !!document.querySelector("#svarInd"));
  await b.fill("#svarInd", "forkert svar"); await b.press("#svarInd", "Enter");
  await vent(h, () => __V.H.fase === "buzz" && __V.H.provet.length === 1);
  const v = await h.evaluate(p => __V.H.spil.runder[0].kategorier[p[0]].spor[p[1]].v, p1);
  check(await h.evaluate((x) => __V.H.delt.find(d => d.navn === "Blåt hold").point === -x, v), "forkert svar: B mister point, A kan buzze");
  await vent(a, () => __S.D.st.fase === "buzz" && !!document.querySelector("#buzzer:not([disabled])"));
  await a.keyboard.press("Space");
  await vent(h, id => __V.H.svarer === id, ida);
  const rigtigt = await h.evaluate(p => __V.H.spil.runder[0].kategorier[p[0]].spor[p[1]].svar[0], p1);
  await vent(a, () => !!document.querySelector("#svarInd"));
  await a.fill("#svarInd", rigtigt); await a.press("#svarInd", "Enter");
  await vent(h, () => __V.H.fase === "vis");
  check(await h.evaluate(([x, id]) => __V.H.delt.find(d => d.id === id).point === x && __V.H.vaelger === id, [v, ida]), "rigtigt svar: A får point og vælger næste");
  await h.screenshot({ path: SHOTS + "/8_vis.png" });
  await vent(b, () => document.querySelector(".resultat") && document.querySelector(".resultat").textContent.includes("Rødt"));
  check(true, "deltagere ser resultat og facit");
  // læreren retter B's forkerte svar? – nej: retter seneste (A) til forkert og tilbage igen
  await h.click('#styring [data-a="ret"]');
  check(await h.evaluate(([x, id]) => __V.H.delt.find(d => d.id === id).point === -x, [v, ida]), "læreren kan rette et svar til forkert (−2×værdi)");
  await h.click('#styring [data-a="ret"]');
  check(await h.evaluate(([x, id]) => __V.H.delt.find(d => d.id === id).point === x, [v, ida]), "… og godkende det igen");
  await h.click('#styring [data-a="videre"]');
  await vent(h, () => __V.H.fase === "tavle");
  // Daily Double via A
  const ddp = await h.evaluate(() => { const r = __V.H.spil.runder[0]; for (let k = 0; k < 6; k++) for (let i = 0; i < 5; i++) if (r.kategorier[k].spor[i].dd) return [k, i]; });
  await vent(a, () => !!document.querySelector("#spTavle"));
  await a.click(`#spTavle .felt[data-k="${ddp[0]}"][data-r="${ddp[1]}"]`);
  await vent(h, () => __V.H.fase === "dd");
  await h.screenshot({ path: SHOTS + "/9_dd.png" });
  await vent(a, () => !!document.querySelector("#ddBud"));
  await a.fill("#ddBud", "500"); await a.click("#ddOk");
  await vent(h, () => __V.H.fase === "svar" && __V.H.ddBud === 500);
  const ddsv = await h.evaluate(p => __V.H.spil.runder[0].kategorier[p[0]].spor[p[1]].svar[0], ddp);
  await vent(a, () => !!document.querySelector("#svarInd")); await a.fill("#svarInd", ddsv); await a.press("#svarInd", "Enter");
  await vent(h, () => __V.H.fase === "vis");
  check(await h.evaluate(([x, id]) => __V.H.delt.find(d => d.id === id).point === x + 500, [v, ida]), "Daily Double: bud 500 vundet");
  // forfalskninger: en elev der efterligner A (ukrypteret/forkert nøgle) og en falsk "tavle" der lukker spillet
  const pA = await h.evaluate(id => __V.H.delt.find(d => d.id === id).point, ida);
  await b.evaluate(id => { __S.D.ind.send({ type: "broadcast", event: "m", payload: { id, h: { kty: "EC", crv: "P-256", x: "AAAA", y: "AAAA" }, iv: "AAAAAAAAAAAAAAAA", c: "AAAA" } }); }, ida);
  await b.evaluate(() => { __S.D.ch.send({ type: "broadcast", event: "m", payload: { t: "st", v: 1e15, fase: "lukket" } }); __S.D.ch.send({ type: "broadcast", event: "m", payload: { t: "sig", d: JSON.stringify({ t: "st", v: 1e15, fase: "lukket" }), s: "AAAA", k: { s: { kty: "EC", crv: "P-256", x: "AAAA", y: "AAAA" }, h: { kty: "EC", crv: "P-256", x: "AAAA", y: "AAAA" } } } }); });
  await a.waitForTimeout(900);
  check(await a.evaluate(() => !!__S.D.st && __S.D.st.fase !== "lukket" && __S.D.v < 1e15), "forfalsket tavle-besked (ukrypteret og falsk signatur) afvises af eleverne");
  check(await h.evaluate(([id, p]) => __V.H.delt.find(d => d.id === id).point === p && __V.H.delt.length === 2, [ida, pA]), "forfalsket elevbesked med andens id afvises af tavlen");
  // genindlæsning af B midt i spillet
  await b.reload(); await vent(b, () => __S.D && __S.D.st && __S.D.st.delt.length === 2, null, 15000);
  check(await b.evaluate(() => __S.D.st.delt.find(d => d.id === __S.D.id).navn === "Blåt hold"), "deltager kommer tilbage efter genindlæsning med samme point");
  check(await h.evaluate(() => __V.H.delt.length === 2), "ingen dublet efter genindlæsning");
  // spring til finalen: begge > 0
  await h.evaluate(() => { const H = __V.H; H.spil.runder.forEach(r => r.kategorier.forEach(k => k.spor.forEach(x => x.brugt = true))); H.ri = H.spil.runder.length - 1; H.delt.forEach(d => d.point = 1000); H.fase = "vis"; __V.efterSpor(); });
  await vent(h, () => __V.H.fase === "mellem"); await h.click('#styring [data-a="videre"]');
  await vent(h, () => __V.H.fase === "fkat");
  for (const [p, bud] of [[a, "600"], [b, "1000"]]) { await vent(p, () => !!document.querySelector("#fBud")); await p.fill("#fBud", bud); await p.click("#fOk"); }
  await vent(h, () => __V.H.fase === "fspor");
  const fsv = await h.evaluate(() => __V.H.spil.finale.svar[0]);
  await vent(a, () => !!document.querySelector("#fSvar")); await a.fill("#fSvar", fsv); await a.click("#fSend");
  await vent(b, () => !!document.querySelector("#fSvar")); await b.fill("#fSvar", "ved ikke"); await b.click("#fSend");
  await vent(h, () => __V.H.fase === "fvis");
  await h.click('#styring [data-a="afsl"]'); await h.click('#styring [data-a="afsl"]');
  await h.screenshot({ path: SHOTS + "/10_finale.png" });
  await h.click('#styring [data-a="afsl"]');
  await vent(h, () => __V.H.fase === "slut");
  check(await h.evaluate(() => { const d = __V.H.delt; return d.find(x => x.navn === "Rødt hold").point === 1600 && d.find(x => x.navn === "Blåt hold").point === 0; }), "finale: +600 og −1000");
  await vent(a, () => document.querySelector("#spMidt h2").textContent.includes("vandt"));
  check(true, "vinderen får besked på sin skærm");
  await h.waitForTimeout(600); await h.screenshot({ path: SHOTS + "/11_slut.png" });
  // ---------- EDITOR ----------
  const e = await side(await br.newContext(), errs, "editor.html");
  await e.click("#bNyt"); await e.fill("#saetNavn", "Coraline");
  await e.fill(".kNavn", "Personer"); await e.fill(".sLed >> nth=0", "Hun flytter ind i et nyt hus"); await e.fill(".sSvar >> nth=0", "Coraline, Coraline Jones");
  await e.click("#bGem"); await e.click("#bDel");
  const link = await e.inputValue("#delUrl");
  check(link.includes("#saet=") && link.length < 2000, "editor: del som link (" + link.length + " tegn)");
  const e2 = await side(await br.newContext(), errs, "editor.html" + link.slice(link.indexOf("#")));
  await e2.waitForSelector('[data-a="ja"]'); await e2.click('[data-a="ja"]');
  check(await e2.evaluate(() => JSON.parse(localStorage.getItem("jeopardy-saet"))[0].kategorier[0].spor[0].svar[1] === "Coraline Jones"), "editor: link åbnes og tavlesættet gemmes hos modtageren");
  check(errs.length === 0, "ingen JS-fejl " + errs.slice(0, 4).join(" | "));
  console.log(fails ? fails + " FEJL" : "ALT OK"); await br.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
