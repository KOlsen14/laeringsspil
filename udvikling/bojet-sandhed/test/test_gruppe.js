/* node test_gruppe.js – fire elever i hver sin fane mod en falsk Realtime (samme mock som Jeopardy) */
const { chromium } = require("playwright"), path = require("path"), http = require("http"), fs = require("fs"), assert = require("assert");
const rod = path.resolve(__dirname, "../../.."), mock = fs.readFileSync(rod + "/udvikling/jeopardy/test/mock_supabase.js", "utf8"), SAG = require(rod + "/bojet-sandhed/sag.js"), ud = "/tmp/skud-gruppe"; fs.mkdirSync(ud, { recursive: true });
let t = 0; const ok = (x, m) => { t++; assert(x, m); };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(rod, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": f.endsWith(".js") ? "text/javascript" : f.endsWith(".css") ? "text/css" : "text/html" }); r.end(d); }); }).listen(0);
  const url = `http://localhost:${srv.address().port}/bojet-sandhed/`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1366, height: 680 } }), fejl = [], beskeder = [];
  await c.route(/googleapis|gstatic/, r => r.abort()); await c.route(/jsdelivr/, r => r.fulfill({ contentType: "text/javascript", body: mock }));
  const ny = async () => { const p = await c.newPage(); p.on("pageerror", e => fejl.push(e.message)); p.setDefaultTimeout(12000); await p.goto(url); return p; };
  const navne = ["Ida", "Bo", "Mads", "<b>Liv</b>"], ps = [await ny()]; await ps[0].click('[data-g="gruppe"]'); await ps[0].fill("#navn", navne[0]); await ps[0].click('[data-g="opret"]'); const kode = await ps[0].textContent(".kode");
  /* aflyt kanalen som en nysgerrig elev */
  const spion = await c.newPage(); await spion.goto(url); await spion.evaluate(k => { window.hoert = []; new BroadcastChannel("mock-bojet-" + k).onmessage = e => window.hoert.push(JSON.stringify(e.data)); }, kode);
  for (let i = 1; i < 4; i++) { const p = await ny(); ps.push(p); await p.click('[data-g="gruppe"]'); await p.fill("#navn", navne[i]); await p.fill("#kode", kode); await p.click('[data-g="deltag"]'); await p.waitForSelector("text=Samles ved porten"); }
  await ps[0].waitForFunction(() => document.querySelectorAll(".spl li").length === 4); ok(!(await ps[1].$(".spl li b")), "navne bliver ikke til HTML"); await ps[0].click('[data-g="start"]');
  const H = () => ps[0].evaluate(() => JSON.parse(sessionStorage.getItem("bs-vaert")));
  global.PS = ps; const alle = f => Promise.all(ps.map(f)); let h;
  await alle(p => p.waitForSelector("text=Din hemmelige rolle")); h = await H(); ps.forEach((p, i) => p._i = i); var forrFane = ps[h.spillere.findIndex(x => x.id === h.forr)]; const ids = h.spillere.map(s => s.id), fi = ids.indexOf(h.forr); ok(fi >= 0);
  for (let i = 0; i < 4; i++) { const x = await ps[i].$("[data-hold]"), bb = await x.boundingBox(); await ps[i].bringToFront(); await ps[i].mouse.move(bb.x + 9, bb.y + 9); await ps[i].mouse.down(); const r = await ps[i].textContent("#rolle"); ok(r.includes("FORRÆDER") === (i === fi), "rolle"); await ps[i].mouse.up(); ok(!(await ps[i].textContent("#rolle"))); }
  await alle(p => p.click('.perg [data-g="klar"]'));
  for (let n = 0; n < 5; n++) {
    await alle(p => p.waitForSelector(`.perg h2:has-text("Nat ${n + 1}: ${SAG.NAETTER[n].rum}")`)); 
    if (n === 1) { await ps[2].reload(); await ps[2].waitForSelector(".perg h2"); }
    if (n === 2) { const i = 3, rolle = (h.forr === h.spillere[i].id); await ps[i].close(); const p = await ny(); p._i = i; await p.click('[data-g="gruppe"]'); await p.fill("#navn", navne[i]); await p.fill("#kode", kode); await p.click('[data-g="deltag"]'); await p.waitForSelector(".ved", { timeout: 40000 }); if (rolle) var nyForr = p; ps[i] = p; h = await H(); ok(h.spillere.length === 4 && !h.spillere[i].off, "tilbage på pladsen"); ok((h.forr === h.spillere[i].id) === rolle, "samme rolle"); if (rolle) forrFane = p; }
    if (n === 2) { await ps[0].reload(); await ps[0].waitForSelector(".perg h2"); }
    await alle(p => p.click('.perg [data-g="klar"]'));
    await alle(async (p, i) => { await p.waitForSelector("#seglF"); const o = await p.textContent(".perg .stor b"), tx = await p.textContent(".perg .stor"), op = SAG.SEGL[n].find(x => x.o === o && tx.includes(x.k || x.s.split("___")[0].trim())); await p.fill("#seglF", op.a[0]); await p.keyboard.press("Enter"); });
    await alle(p => p.waitForSelector("[data-segl]")); for (const p of ps) { const a = (await p.$$("[data-segl]")).length; const b = (await p.$$("[data-segl]:not(:disabled)")).length; ok(a === 6 && (p === forrFane ? b <= 3 : b === 6), "valg"); }
    if (!n) { await ps[fi].screenshot({ path: ud + "/forraeder.jpg", type: "jpeg" }); }
    for (const p of ps) await p.click("[data-segl]:not(:disabled)");
    await alle(p => p.waitForSelector(".perg .saet")); h = await H(); ok(Object.values(h.breve).flat().length === 6 && new Set(Object.values(h.breve).flat()).size === 6, "alle seks breve delt ud"); ok(Object.values(h.breve).filter(a => a.length).every(a => a.length >= 1 && a.length <= 2));
    ok(Object.keys(h.G.aendret).filter(x => x[0] == n).length === 1, "én ændring");
    if (n === 3) { const k = h.spillere.findIndex((s, i) => i && i !== fi); await ps[k].click('.top [data-g="stop"]'); await ps[k].click('#lag [data-g="forlad"]'); await ps[k].waitForSelector(".valg3"); await ps[k].close(); ps.splice(k, 1); await ps[0].waitForTimeout(700); h = await H(); ok(Object.values(h.breve).flat().filter(Boolean).length === 6, "breve arvet"); }
    await Promise.all(ps.map(async p => { for (let j = 0; j < 7; j++) { await p.waitForTimeout(500); if (await p.$("text=Rådet samles")) break; if (await p.$('[data-g="naeste"]')) { await p.click('[data-g="naeste"]'); } const k = await p.$('[data-g="intet"]:not([disabled])'); if (!k) continue; const s = (await p.textContent(".saet")).replace(/[»«”]/g, "").trim(); h = await H();
      let ramt = null; for (const f of SAG.FIGURER) { const u = SAG.NAETTER[n].udsagn[f.id], v = u.s.replace(/\{(.+)\|(.+)\}/, "$2"); if (v === s) ramt = u; } if (!ramt) { await k.click().catch(() => {}); continue; }
      const pre = ramt.s.split("{")[0].trim(), i0 = pre ? pre.split(/\s+/).length : 0; await p.click(`[data-ord="${i0}"]`); await p.click(`[data-type="${ramt.type || SAG.NAETTER[n].laer}"]`); } }));
    await alle(p => p.waitForSelector("text=Rådet samles")); h = await H(); ok(Object.keys(h.G.fund).filter(x => x[0] == n).length >= 1);
    if (n === 1) { const x = Object.keys(h.G.aendret).find(x => x[0] === "1"); await ps[1].click('[data-g="falle"]'); const kn = await ps[1].$(`[data-tjek="${x}"]`); if (kn) { await kn.click(); await ps[2].click("[data-ja]"); await ps[0].waitForFunction(() => JSON.parse(sessionStorage.getItem("bs-vaert")).G.lys === 4); await ps[2 % ps.length].waitForSelector(".lys.slukket"); } }
    await alle((p, i) => p.click(`[data-fig="${["munken", "smeden", "kokken", "vagten"][(p._i + n) % 4]}"]`)); await ps[1].waitForFunction(k => document.querySelectorAll(".mist b").length === k, ps.length); if (n === 2) await ps[1].screenshot({ path: ud + "/raad.jpg", type: "jpeg" });
    ok((await ps[1].$$(".mist b")).length === ps.length, "alles mistanke vises");
    /* alle private beskeder er lige lange, så rollen ikke kan aflæses */
    const lgd = await spion.evaluate(() => [...new Set(window.hoert.filter(s => s.includes('"lp"')).map(s => JSON.parse(s).payload.c.length))]); ok(lgd.length === 1, "længder " + lgd);
    /* hemmeligheder på kanalen? */
    const hoert = await spion.evaluate(() => window.hoert.filter(s => s.includes('"sig"')).map(s => JSON.parse(JSON.parse(s).payload.d))); for (const m of hoert) { const s = JSON.stringify(m); ok(!s.includes('"ulv"') && !s.includes("aendret") && !s.includes('"forr"') && !s.includes("slip"), "ingen hemmeligheder i den fælles tilstand"); }
    await alle(p => p.click('.perg [data-g="klar"]'));
  }
  await alle(p => p.waitForSelector("text=Afgiv dommen")); h = await H(); const ulv = h.G.ulv, spor = Object.keys(h.G.slip).filter(x => x.endsWith(ulv)); 
  const doem = async (p, f, i) => { await p.click(`[data-fig="${f}"]`); await p.click(`[data-bev]`); const fr = await p.$$("[data-forr]"); const v = []; for (const x of fr) v.push([x, await x.getAttribute("data-forr")]); await (v.find(a => a[1] === h.forr) || v[0])[0].click(); await p.click('.perg [data-g="dom"]'); };
  /* uenighed først: alle vælger hver sin */
  const tre = SAG.FIGURER.map(f => f.id).filter(f => f !== ulv); await Promise.all(ps.map((p, i) => doem(p, i ? tre[i] : ulv, i))); await alle(p => p.waitForSelector("text=I er ikke enige")); await ps[1].screenshot({ path: ud + "/dom.jpg", type: "jpeg" });
  await Promise.all(ps.map((p, i) => doem(p, ulv, i))); await alle(p => p.waitForSelector("text=Ulven er fanget!")); ok((await ps[1].textContent(".perg")).includes("var forræderen")); await ps[1].waitForTimeout(4300); await ps[1].screenshot({ path: ud + "/slut.jpg", type: "jpeg" });
  await ps[1].fill("#till", "Min tekst"); await ps[1].waitForTimeout(6500); ok(await ps[1].inputValue("#till") === "Min tekst", "teksten bliver stående");
  await ps[0].click('[data-g="start"]'); await ps[0].click('#lag [data-g="start"]'); await alle(p => p.waitForSelector("text=Din hemmelige rolle")); h = await H(); ok(h.G.ulv !== ulv, "ny ulv");
  const sen = await ny(); await sen.click('[data-g="gruppe"]'); await sen.fill("#navn", "Sen"); await sen.fill("#kode", kode); await sen.click('[data-g="deltag"]'); await sen.waitForSelector("text=allerede i gang"); await ps[0].click('.top [data-g="stop"]'); await ps[0].click('#lag [data-g="forlad"]'); await ps[1].waitForSelector("text=Værten har lukket spillet");
  const tal = await ps[0].evaluate(() => window.__mock.count); console.log(fejl.length ? "SKÆRMFEJL " + fejl.join(" | ") : "ingen skærmfejl"); ok(!fejl.length); console.log("BESTÅET:", t, "tjek"); await b.close(); srv.close();
})().catch(e => { console.error("FEJLET efter", t, String(e).slice(0,400)); (async()=>{ for (const [i,p] of (global.PS||[]).entries()) console.log(i, await p.evaluate(() => [...document.querySelectorAll(".perg,.boks,#toast.vis")].map(x => x.innerText.slice(0,260)).join("//")).catch(() => "lukket")); process.exit(1); })(); });
