/* Fravær, genindlæsning, sen ankomst, rundeskift, smedje, highscore – 7 elever (hold 4/3), live-elevside, testvært. */
const {chromium, server, Net, sleep, side, vent, vaert, join} = require("./rb");
const out = []; const log = (...a) => { const s = a.join(" "); out.push(s); console.log(s); };
const tilDoer = (p, j) => p.evaluate(j => { const L = __hk.layout(), b = L.baser[__hk.mitIdx()]; Object.assign(__hk.ME, {x: b.dx + (b.side === "l" ? 40 : b.side === "r" ? -40 : j * 22 - 33), y: b.dy + (b.side === "t" ? 40 : b.side === "b" ? -40 : j * 22 - 33), vx: 0, vy: 0, tx: null, ty: null, sti: []}); __hk.sendPos(true); }, j);
(async () => {
  const srv = await server(8798), net = new Net({lat: [40, 600]}), b = await chromium.launch(), errs = [];
  const host = await side(b, net, "http://localhost:8798/udvikling/redaktionen/test/holdkamp/vaert.html?test=1&fri=1&rs=75&ts=6&ks=2&fk=10", errs);
  const kode = await vaert(host);
  const LIVE = "http://localhost:8798/udvikling/redaktionen/test/holdkamp/index.html?test=1";
  const el = [];
  for (let i = 0; i < 7; i++) { const p = await side(b, net, LIVE, errs); await join(p, "Elev" + (i + 1), kode); el.push(p); }
  await vent(host, () => Object.keys(__hk.H.sp).length === 7, null, 30000);
  await host.click("#bHold"); await sleep(1500); await host.click("#bStart");
  await vent(host, () => __hk.H.fase === "runde", null, 20000);
  /* rundestart: hvad ser eleverne de første 4 sek.? */
  const set = new Set(); const tS = Date.now();
  while (Date.now() - tS < 4000) { for (const p of el) { const t = await p.evaluate(() => (document.getElementById("pFelt") || {}).textContent || "").catch(() => ""); if (/ikke på et hold/.test(t)) set.add("ikke-på-hold"); if (/Henter/.test(t)) set.add("henter"); } await sleep(150); }
  log("1 rundestart, elevtekster set de første 4 s:", [...set].join(",") || "ingen fejltekst");
  const ids = await Promise.all(el.map(p => p.evaluate(() => __hk.D.id)));
  let H = await host.evaluate(() => JSON.parse(JSON.stringify(__hk.H)));
  const hi = id => H.hold.findIndex(h => h.med.includes(id));
  const t3 = H.hold.findIndex(h => h.med.length === 3), t4 = 1 - t3;
  const p3 = el.filter((p, i) => hi(ids[i]) === t3), p4 = el.filter((p, i) => hi(ids[i]) === t4);
  log("hold:", H.hold.map(h => h.med.length).join("/"));
  /* 2: hold på 3 – én lukker fanen */
  const ud = p3[2]; const udId = await ud.evaluate(() => __hk.D.id); await ud.context().close();
  const tOff = Date.now();
  await vent(host, id => !__hk.H.sp[id].on, udId, 30000, "frakoblet");
  log("2 frakoblet registreret efter", ((Date.now() - tOff) / 1000).toFixed(1), "s (fk=10 i test; live 25 s)");
  const ejere = await host.evaluate(([t, id]) => __hk.H.hold[t].r[1].d.map(d => d.ejere.filter(x => x !== id).length), [t3, udId]);
  log("   dele med aktiv ejer efter overtagelse:", ejere.join(","));
  await sleep(1500);
  const mid3 = H.hold[t3].r[1].mid;
  for (const [j, p] of p3.slice(0, 2).entries()) {
    const mine = await p.evaluate(() => (__hk.D.P.dele || []).filter(d => !d.loest).map(d => d.dn));
    for (const dn of mine) { const f = await host.evaluate(([m, dn]) => __hk.facit(m + "-D" + (dn + 1)), [mid3, dn]); await p.evaluate(([dn, a]) => __hk.handling({t: "del", dn, ans: a}), [dn, f.ans]); await sleep(300); }
  }
  await vent(host, t => __hk.H.hold[t].r[1].d.every(d => d.loest), t3, 20000, "alle dele løst");
  await tilDoer(p3[0], 0); await tilDoer(p3[1], 1); await sleep(2000);
  log("   to tilbage ved døren:", JSON.stringify(await host.evaluate(t => __hk.vedDoer(t), t3)));
  await p3[0].evaluate(k => __hk.handling({t: "kode", tekst: k}), await host.evaluate(m => __hk.laasKode(m), mid3)); await sleep(3500);
  log("   lås åben med 2 af 3:", await host.evaluate(t => __hk.H.hold[t].r[1].aaben, t3));
  /* 3: genindlæsning midt i runden */
  const rp = p4[1]; const before = await rp.evaluate(() => ({id: __hk.D.id, dele: (__hk.D.P.dele || []).map(d => d.dn), x: Math.round(__hk.ME.x)}));
  await rp.evaluate(() => { __hk.ME.tx = __hk.ME.x + 200; __hk.ME.ty = __hk.ME.y; }); await sleep(1500);
  const tR = Date.now(); await rp.reload();
  await vent(rp, () => __hk.D.P && __hk.D.P.mission && !document.getElementById("sSpil").hidden, null, 20000, "genindlæst");
  const after = await rp.evaluate(() => ({id: __hk.D.id, dele: (__hk.D.P.dele || []).map(d => d.dn), x: Math.round(__hk.ME.x)}));
  log("3 genindlæsning: tilbage i spillet efter", ((Date.now() - tR) / 1000).toFixed(1), "s · samme id:", before.id === after.id, "· dele", before.dele.join(","), "→", after.dele.join(","), "· x", before.x, "→", after.x);
  /* 4: sen ankomst midt i runden */
  const sen = await side(b, net, LIVE, errs); await join(sen, "Sen", kode);
  await vent(sen, () => __hk.D.P && __hk.D.P.opg && !document.getElementById("sSpil").hidden, null, 20000, "sen med");
  log("4 sen ankomst: hold", await sen.evaluate(() => __hk.D.P.holdnavn), "· egen opgave:", await sen.evaluate(() => !!__hk.D.P.opg), "· dele:", await sen.evaluate(() => (__hk.D.P.dele || []).length), "· gulvposition:", await sen.evaluate(() => __hk.ME.n >= 0));
  log("   dør hold med sen elev:", JSON.stringify(await host.evaluate(() => __hk.H.hold.map((h, i) => __hk.vedDoer(i)))));
  /* skærmbilleder: lærerens gulv og en elev */
  await host.screenshot({path: "/tmp/byg3/vaert_gulv.png"}); await p3[0].screenshot({path: "/tmp/byg3/elev_doer.png"});
  /* 5: svar præcis ved rundeslut */
  const sidst = p4[0];
  await vent(host, () => __hk.H.slutAt - Date.now() < 600, null, 90000, "rundeslut nær");
  await sidst.evaluate(() => { if (__hk.T.opg) { __hk.T.opg.ans = __hk.T.opg.ans.map(() => ""); __hk.T.opg.phase = "work"; __hk.aflever(__hk.T.opg, "opg"); } });
  await vent(host, () => __hk.H.fase === "tavle", null, 20000);
  await vent(host, () => __hk.H.fase === "runde" && __hk.H.runde === 2, null, 30000, "runde 2");
  await sleep(4000);
  log("5 efter rundeskift: elever med hængende 'wait'/aktiv:", JSON.stringify(await Promise.all([...p4, ...p3.slice(0, 2), sen].map(p => p.evaluate(() => [!!__hk.D.aktiv, __hk.D.kø.length, __hk.T.opg && __hk.T.opg.phase]).catch(() => "luk")))));
  log("   frakoblet elev stadig på holdet:", await host.evaluate(id => !!__hk.H.hold.find(h => h.med.includes(id)), udId), "· får dele i runde 2:", await host.evaluate(([t, id]) => __hk.H.hold[t].r[2].d.some(d => d.ejere.includes(id)), [t3, udId]));
  /* runde 3: smedjen */
  await host.click("#bNu"); await vent(host, () => __hk.H.fase === "tavle"); await host.click("#bVidere");
  await vent(host, () => __hk.H.fase === "runde" && __hk.H.runde === 3, null, 30000, "runde 3"); await sleep(3500);
  for (const [j, p] of p4.slice(0, 2).entries()) await p.evaluate(j => { const L = __hk.layout(); Object.assign(__hk.ME, {x: L.smedje.x + 80 * Math.cos(j * 2), y: L.smedje.y + 80 * Math.sin(j * 2), vx: 0, vy: 0, tx: null, ty: null, sti: []}); __hk.sendPos(true); }, j);
  await sleep(2000);
  const ord = await p4[0].evaluate(() => __hk.D.P.smedje && __hk.D.P.smedje.ord);
  await p4[0].evaluate(o => __hk.handling({t: "smed", tekst: "Da " + o[0] + " faldt, kørte " + o[3] + ", som alle elskede, fordi den var gul."}), ord);
  await sleep(4000);
  log("6 smedje (skabelon, 1. forsøg):", JSON.stringify(await host.evaluate(t => { const x = __hk.H.hold[t].r[3]; return {smed: x.smed, n: x.sm && x.sm.n}; }, t4)), "ord:", ord.join(" "));
  await host.click("#bNu"); await vent(host, () => __hk.H.fase === "slut", null, 15000); await sleep(2500);
  const hs1 = net.hs.map(r => r.kamp + ":" + r.navn + ":" + r.point);
  log("7 highscore efter kamp 1:", hs1.join(" | "));
  await host.click("#bNy"); await sleep(1500);
  log("   'Ny kamp med samme hold' → fase", await host.evaluate(() => __hk.H.fase), "· elever:", await host.evaluate(() => Object.keys(__hk.H.sp).length), "· elevside fase:", await p4[0].evaluate(() => __hk.D.st && __hk.D.st.fase));
  await host.evaluate(() => { __hk.H.fase; }); await host.click("#bStart");
  await vent(host, () => __hk.H.fase === "runde", null, 20000); await host.evaluate(() => document.getElementById("bSlut").click()).catch(() => {});
  host.on("dialog", d => d.accept()); await host.click("#bSlut").catch(() => {}); await sleep(3000);
  log("   highscore efter kamp 2 (afsluttet straks):", net.hs.map(r => r.kamp.slice(-4) + ":" + r.navn + ":" + r.point).join(" | "));
  log("konsolfejl:", JSON.stringify(errs.slice(0, 8)));
  require("fs").writeFileSync("/tmp/byg3/fravaer.out", out.join("\n"));
  await b.close(); srv.close();
})().catch(e => { console.error("AFBRUDT", e); require("fs").writeFileSync("/tmp/byg3/fravaer.out", out.join("\n") + "\nAFBRUDT " + e); process.exit(1); });
