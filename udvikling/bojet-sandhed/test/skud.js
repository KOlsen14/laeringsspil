/* node skud.js <mappe> – spiller alene-spillet igennem og tager skærmbilleder */
const { chromium } = require("playwright"), path = require("path"), http = require("http"), fs = require("fs"); const rod = path.resolve(__dirname, "../../.."), ud = process.argv[2] || "/tmp/skud"; fs.mkdirSync(ud, { recursive: true });
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(rod, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": f.endsWith(".js") ? "text/javascript" : f.endsWith(".css") ? "text/css" : "text/html" }); r.end(d); }); }).listen(0);
  const url = `http://localhost:${srv.address().port}/bojet-sandhed/`, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1366, height: 680 } }); const fejl = []; p.on("pageerror", e => fejl.push(e.message));
  await p.route(/googleapis|gstatic|jsdelivr/, r => r.abort()); const s = n => p.screenshot({ path: `${ud}/${n}.jpg`, type: "jpeg", quality: 80 });
  await p.goto(url); await s("0-forside"); await p.click('[data-g="solo"]'); await s("1-rolle");
  const SAG = require(rod + "/bojet-sandhed/sag.js");
  for (let n = 0; n < 5; n++) {
    await p.click('.perg [data-g="klar"]'); await s(`n${n}a-hyl`); await p.click('.perg [data-g="klar"]');
    if (!n) { await p.fill("#seglF", "volapyk"); await p.keyboard.press("Enter"); await p.fill("#seglF", "x"); await p.keyboard.press("Enter"); await s("n0b-segl"); }
    const o = await p.textContent(".perg .stor b"), h = await p.textContent(".perg .stor"); const op = SAG.SEGL[n].find(x => x.o === o && (x.k ? h.includes(x.k) : h.includes(x.s.split("___")[0].trim())));
    await p.fill("#seglF", op.a[0]); await p.keyboard.press("Enter"); await p.click('[data-segl="vagten"]');
    for (let i = 0; i < 6; i++) { if (!i) await s(`n${n}c-vidne`); const H = await p.evaluate(() => JSON.parse(sessionStorage.getItem("bs-vaert"))); const fig = await p.textContent(".perg h2"); const f = SAG.FIGURER.find(f => fig.startsWith(f.navn)).id, x = n + "-" + f, G = H.G;
      const sus = !!G.slip[x] !== !!G.aendret[x]; if (!sus) { await p.click('[data-g="intet"]'); continue; }
      const u = SAG.NAETTER[n].udsagn[f], t = u.s, i0 = t.split("{")[0].trim() ? t.split("{")[0].trim().split(/\s+/).length : 0; await p.click(`[data-ord="${i0}"]`); if (i < 5) await s(`n${n}d-type`); await p.click(`[data-type="${u.type || SAG.NAETTER[n].laer}"]`); await s(`n${n}e-svar`); if (await p.$('[data-g="naeste"]')) await p.click('[data-g="naeste"]'); }
    await p.waitForSelector("text=Tænk over natten"); if (n === 2) { await p.click("[data-tjek]"); } await p.click('[data-fig="kokken"]'); await s(`n${n}f-raad`);
  }
  await p.click('.perg [data-g="klar"]'); await s("x-dom0"); const H = await p.evaluate(() => JSON.parse(sessionStorage.getItem("bs-vaert"))); await p.click(`[data-fig="${H.G.ulv}"]`);
  for (const x of Object.keys(H.G.slip).filter(x => x.endsWith(H.G.ulv))) { const b = await p.$(`[data-bev="${x}"]`); if (b) await b.click(); } await s("x-dom"); await p.click('.perg [data-g="dom"]'); await p.waitForTimeout(4500); await s("y-slut"); await p.screenshot({ path: ud + "/y-slut-hel.jpg", type: "jpeg", quality: 70 }); await p.evaluate(() => document.querySelector(".slut").scrollTo(0, 560)); await s("y-slut2"); await p.evaluate(() => document.querySelector(".slut").scrollTo(0, 1500)); await s("y-slut3");
  await p.click('[data-g="forlad"]'); await p.click('[data-g="ulv"]'); await s("u-intro");
  for (let n = 0; n < 5; n++) { await p.click("[data-u]"); for (let q = 0; q < 3; q++) { const sp = SAG.ULV[n].sp[q]; await p.fill("#ulvF", n === 1 ? sp.roeb[0] : sp.ok[0]); if (!n && !q) await s("u-sp"); await p.keyboard.press("Enter"); if (n === 1 && !q) await s("u-roeb"); await p.click("[data-u]"); } } await p.waitForTimeout(3500); await s("u-slut");
  console.log(fejl.length ? "FEJL: " + fejl.join("\n") : "ingen skærmfejl"); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
