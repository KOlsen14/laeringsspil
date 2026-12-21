const {chromium, server, Net, sleep, side, vent, vaert, join} = require("./rb");
(async () => {
  const srv = await server(8794), net = new Net({lat: [40, 300]}), b = await chromium.launch(), errs = [];
  const host = await side(b, net, "http://localhost:8794/udvikling/redaktionen/test/holdkamp/vaert.html?test=1&rs=25&ts=4&ks=1", errs);
  const kode = await vaert(host); const LIVE = "http://localhost:8794/udvikling/redaktionen/test/holdkamp/index.html?test=1"; const el = [];
  for (let i = 0; i < 6; i++) { const p = await side(b, net, LIVE, errs); await join(p, "S" + i, kode); el.push(p); }
  await vent(host, () => Object.keys(__hk.H.sp).length === 6); await host.click("#bStart");
  await vent(host, () => __hk.H.fase === "runde"); await sleep(3000);
  const A = el[5], id = await A.evaluate(() => __hk.D.id);
  /* A går til et hjørne i runde 1 */
  await A.evaluate(() => { Object.assign(__hk.ME, {x: 100, y: 500, vx: 0, vy: 0, tx: null, ty: null, sti: []}); __hk.sendPos(true); });
  await vent(host, () => __hk.H.fase === "tavle", null, 40000);
  /* A står med en piletast nede, da runde 2 starter (som en ivrig elev) */
  await A.evaluate(() => document.dispatchEvent(new KeyboardEvent("keydown", {key: "ArrowDown"})));
  await vent(host, () => __hk.H.fase === "runde" && __hk.H.runde === 2, null, 30000);
  const start = await host.evaluate(id => ({x: Math.round(__hk.H.sp[id].g.x), y: Math.round(__hk.H.sp[id].g.y), gn: __hk.H.sp[id].gn}), id);
  await sleep(700); await A.evaluate(() => document.dispatchEvent(new KeyboardEvent("keyup", {key: "ArrowDown"})));
  await vent(A, () => __hk.D.P && __hk.D.P.runde === 2 && __hk.D.P.fase === "runde", null, 10000); await sleep(4000);
  const a = await A.evaluate(() => ({x: Math.round(__hk.ME.x), y: Math.round(__hk.ME.y), n: __hk.ME.n})), h = await host.evaluate(id => ({x: Math.round(__hk.H.sp[id].g.x), y: Math.round(__hk.H.sp[id].g.y)}), id);
  console.log("værtens startplads runde 2:", JSON.stringify(start), "· A's egen skærm 4 s senere:", JSON.stringify(a), "· værten tror:", JSON.stringify(h), "· afvigelse", Math.round(Math.hypot(a.x - h.x, a.y - h.y)), "px");
  console.log("fejl", errs); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
