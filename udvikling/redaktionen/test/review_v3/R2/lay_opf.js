const {chromium, server, Net, sleep, side, vent, vaert, join} = require(require("path").join(__dirname, "../../last/revB/rb.js"));
(async () => {
  const srv = await server(8812), net = new Net({lat: [40, 300]}), b = await chromium.launch(), errs = [];
  const host = await side(b, net, "http://localhost:8812/udvikling/redaktionen/test/holdkamp/vaert.html?test=1&rs=60&ts=5&ks=1", errs); await host.setViewportSize({width:1280,height:800});
  const kode = await vaert(host); const LIVE = "http://localhost:8812/redaktionen/holdkamp/index.html"; const el = [];
  for (let i = 0; i < 4; i++) { const p = await side(b, net, LIVE, errs); await p.setViewportSize({width:1280,height:800}); await join(p, "Elev" + i, kode); el.push(p); }
  await vent(host, () => Object.keys(__hk.H.sp).length === 4); await sleep(1000);
  await host.screenshot({path: "/tmp/hk_vaert_lobby.png"});
  await host.click("#bStart"); await vent(host, () => __hk.H.fase === "runde"); await sleep(6000);
  await host.screenshot({path: "/tmp/hk_vaert_runde.png"}); await el[0].screenshot({path: "/tmp/hk_elev_runde.png"});
  const m = p => p.evaluate(() => ({sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth}));
  console.log("gulv", JSON.stringify(await host.evaluate(() => { const r = document.getElementById("gulv").getBoundingClientRect(); return {top: Math.round(r.top), bund: Math.round(r.bottom), b: Math.round(r.width), h: Math.round(r.height), ih: innerHeight}; }))); console.log("vært", JSON.stringify(await m(host)), "elev", JSON.stringify(await m(el[0])));
  /* live-elev: globale? */
  console.log("live elev globals:", JSON.stringify(await el[0].evaluate(() => ({hk: typeof __hk, D: typeof D, ME: typeof ME, sendPos: typeof sendPos, handling: typeof handling}))));
  console.log("fejl", errs); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
