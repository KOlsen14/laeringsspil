const {chromium, server, Net, sleep, side, vent, vaert, join} = require("./rb");
(async () => {
  const srv = await server(8796), net = new Net({lat: [40, 400]}), b = await chromium.launch(), errs = [];
  const host = await side(b, net, "http://localhost:8796/udvikling/redaktionen/test/holdkamp/vaert.html?test=1&rs=30&ts=3&ks=1", errs);
  host.on("dialog", d => d.accept());
  const kode = await vaert(host); const LIVE = "http://localhost:8796/udvikling/redaktionen/test/holdkamp/index.html?test=1"; const el = [];
  for (let i = 0; i < 4; i++) { const p = await side(b, net, LIVE, errs); await join(p, "N" + i, kode); el.push(p); }
  await vent(host, () => Object.keys(__hk.H.sp).length === 4); await host.click("#bStart");
  await vent(host, () => __hk.H.fase === "runde"); await sleep(20000);
  console.log("kamp 1 elev stV", await el[0].evaluate(() => __hk.D.stV), "vært v", await host.evaluate(() => __hk.H.v));
  await host.click("#bSlut"); await vent(host, () => __hk.H.fase === "slut"); await sleep(3000);
  await host.click("#bNy"); await sleep(12000);
  console.log("efter 'Ny kamp med samme hold' (12 s): vært v", await host.evaluate(() => __hk.H.v), "fase", await host.evaluate(() => __hk.H.fase), "| elever fase:", JSON.stringify(await Promise.all(el.map(p => p.evaluate(() => [__hk.D.st && __hk.D.st.fase, __hk.D.stV, __hk.D.st && __hk.D.st.kamp === __hk.D.kamp, !document.getElementById("sTavle").hidden])))));
  await host.click("#bStart"); await sleep(8000);
  console.log("efter Start: vært fase", await host.evaluate(() => __hk.H.fase), "| elever ser:", JSON.stringify(await Promise.all(el.map(p => p.evaluate(() => [__hk.D.st && __hk.D.st.fase, ["sStart","sVent","sSpil","sTavle"].find(s => !document.getElementById(s).hidden)])))));
  console.log("fejl", errs); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
