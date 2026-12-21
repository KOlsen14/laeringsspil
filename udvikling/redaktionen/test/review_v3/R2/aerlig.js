/* ærlige elever går med piletaster og klik (fartkontrol slået TIL) – tæl værtens rettelser (retPos → gn++) */
const {chromium, server, Net, sleep, side, vent, vaert, join} = require(require("path").join(__dirname, "../../last/revB/rb"));
const N = +process.argv[2] || 6, SEK = +process.argv[3] || 60;
(async () => {
  const srv = await server(8797), net = new Net({lat: [40, 500]}), b = await chromium.launch(), errs = [];
  const host = await side(b, net, "http://localhost:8797/udvikling/redaktionen/test/holdkamp/vaert.html?test=1&rs=240&ts=5&ks=1", errs);
  const kode = await vaert(host);
  const el = []; for (let i = 0; i < N; i++) { const p = await side(b, net, "http://localhost:8797/udvikling/redaktionen/test/holdkamp/index.html?test=1", errs); await join(p, "E" + i, kode); el.push(p); }
  await vent(host, n => Object.keys(__hk.H.sp).length === n, N, 30000);
  await host.click("#bHold"); await sleep(1500); await host.click("#bStart");
  await vent(host, () => __hk.H.fase === "runde", null, 20000); await sleep(1500);
  const gn0 = await host.evaluate(() => Object.values(__hk.H.sp).map(s => s.gn || 0));
  const keys = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"], slut = Date.now() + SEK * 1000; let ture = 0;
  await Promise.all(el.map(async (p, i) => { await sleep(i * 300 + Math.random() * 4000);
    while (Date.now() < slut) { const r = Math.random();
      if (r < .7) { const k = keys[Math.floor(Math.random() * 4)]; await p.keyboard.down(k); await sleep(200 + Math.random() * 2500); await p.keyboard.up(k); }
      else { const bx = await p.$eval("#gulv", c => { const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height}; }); await p.mouse.click(bx.x + bx.w * Math.random(), bx.y + bx.h * Math.random()); await sleep(500 + Math.random() * 4000); }
      ture++; await sleep(Math.random() < .3 ? 3000 + Math.random() * 6000 : Math.random() * 800); } }));
  const gn1 = await host.evaluate(() => Object.values(__hk.H.sp).map(s => s.gn || 0));
  console.log("elever", N, "ture", ture, "rettelser pr. elev", gn1.map((g, i) => g - gn0[i]).join(","), "posMs", await host.evaluate(() => __hk.posMs()), "fejl", errs.slice(0, 3)); console.log(JSON.stringify(await host.evaluate(() => __hk.RETLOG)));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
