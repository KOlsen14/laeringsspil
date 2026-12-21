/* opfølgning runde 2: kun scenarie A fra test/last/revB/snyd.js (teleport ~4,5 s efter rundestart). Forventet: "AFBRUDT Error: timeout teleport ved døren" = afvist. */
/* Snyd og dovenskab mod LIVE-elevsiden (redaktionen/holdkamp/index.html – ingen testkroge) + testværten (kun for at læse H/facit). */
const {chromium, server, Net, sleep, side, vent, vaert, join} = require(require("path").join(__dirname, "../../last/revB/rb"));
const out = []; const log = (...a) => { const s = a.join(" "); out.push(s); console.log(s); };
const ANGREB = `<!doctype html><meta charset=utf-8><script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script><script src="/jeopardy/sikker.js"></script><script>
const sb = supabase.createClient("x","y",{auth:{persistSession:false}});
/* falsk vært: egen nøgle, sender signeret "st" på den offentlige kanal */
window.falskVaert = async (kode) => { const V = await Sikker.vaert(); const ch = sb.channel("rvhold-"+kode,{config:{broadcast:{self:false}}}); ch.subscribe(); await new Promise(r=>setTimeout(r,800));
  let v = 1e6; window.__fv = setInterval(async () => { ch.send({type:"broadcast",event:"m",payload: await V.pak({t:"st",v:v++,kode,kamp:"x",fase:"lobby",runde:0,antal:3,rest:0,total:0,hold:[],vent:[],rang:[]})}); }, 300); };
/* spøgelser: N falske elever via samme protokol som elevsiden (hello krypteret til værtens nøgle) + ping */
window.spoegelser = async (kode, n, navn) => { const ch = sb.channel("rvhold-"+kode,{config:{broadcast:{self:false}}}), ind = sb.channel("rvhold-"+kode+"-ind",{config:{broadcast:{self:false}}});
  let vk = null; ch.on("broadcast",{event:"m"},({payload}) => { if (!vk && payload && payload.k) vk = payload.k; }); ch.subscribe();
  while (!vk) await new Promise(r=>setTimeout(r,200));
  const G = []; for (let i=0;i<n;i++) { const s = await Sikker.deltager(); await s.laasVaert(vk); G.push({id:"g"+i+Math.random().toString(36).slice(2,8), s, seq:0}); }
  const send = async (g,p) => { g.seq++; ind.send({type:"broadcast",event:"m",payload: await g.s.lukket(g.id, Object.assign({},p,{seq:g.seq}))}); };
  for (const g of G) { await send(g,{t:"hello",navn:(navn||"Elev")}); await new Promise(r=>setTimeout(r,120)); }
  setInterval(() => G.forEach((g,i) => setTimeout(() => send(g,{t:"ping",pv:0}), i*150)), 9000);
  return G.length; };
</script>`;
(async () => {
  const srv = await server(8799), net = new Net({lat: [40, 600]}), b = await chromium.launch(), errs = [];
  const host = await side(b, net, "http://localhost:8799/udvikling/redaktionen/test/holdkamp/vaert.html?test=1&rs=240&ts=5&ks=1&fk=12", errs);
  const kode = await vaert(host);
  const LIVE = "http://localhost:8799/udvikling/redaktionen/test/holdkamp/index.html?test=1";
  const el = [];
  for (let i = 0; i < 8; i++) { const p = await side(b, net, LIVE, errs); await join(p, "E" + (i + 1), kode); el.push(p); }
  await vent(host, () => Object.keys(__hk.H.sp).length === 8, null, 30000, "8 i lobby");
  await host.click("#bHold"); await sleep(1500); await host.click("#bStart");
  await vent(host, () => __hk.H.fase === "runde", null, 20000);
  await sleep(4500);
  const ids = await Promise.all(el.map(p => p.evaluate(() => __hk.D.id)));
  const H0 = await host.evaluate(() => JSON.parse(JSON.stringify(__hk.H)));
  const holdAf = id => H0.hold.findIndex(h => h.med.includes(id));
  const team = t => el.filter((p, i) => holdAf(ids[i]) === t);
  log("hold:", H0.hold.map(h => h.med.length).join("/"));
  /* A: teleport via konsollen (live-side, ingen testkrog): __hk.ME og sendPos er globale */
  const t0 = Date.now();
  const flyt = await Promise.all(team(0).map((p, j) => p.evaluate(j => { const L = __hk.layout(), b = L.baser[__hk.mitIdx()]; const fra = {x: __hk.ME.x, y: __hk.ME.y};
    Object.assign(__hk.ME, {x: b.dx + (b.side === "l" ? 40 : b.side === "r" ? -40 : j * 20 - 30), y: b.dy + (b.side === "t" ? 40 : b.side === "b" ? -40 : j * 20 - 30), vx: 0, vy: 0, tx: null, ty: null, sti: []}); __hk.sendPos(true); return Math.round(Math.hypot(__hk.ME.x - fra.x, __hk.ME.y - fra.y)); }, j)));
  await vent(host, () => __hk.vedDoer(0).alle, null, 10000, "teleport ved døren");
  log("A teleport: hele hold 0 ved døren efter", Date.now() - t0, "ms; flyttet", flyt.join("/"), "px (fart 260 px/s ⇒ normalt", flyt.map(x => (x / 260).toFixed(1)).join("/"), "s)");
  log("DBG", JSON.stringify(await host.evaluate(() => Object.values(__hk.H.sp).map(sp => [sp.gr && sp.gr.m, sp.gr && Math.round(sp.gr.x), sp.gr && Math.round((performance.now ? 0 : 0)), sp.g && Math.round(sp.g.x), sp.g && Math.round(sp.g.y)]))));
  await b.close(); srv.close(); return;
  /* B: løs dele fra døren (langt fra sedlerne) via konsollen: __hk.handling() er global */
  const mid = H0.hold[0].r[1].mid;
  for (const [i, p] of el.entries()) { if (holdAf(ids[i]) !== 0) continue;
    const mine = await p.evaluate(() => (__hk.D.P.dele || []).filter(d => !d.loest).map(d => d.dn));
    for (const dn of mine.slice(0, 1)) { const f = await host.evaluate(([mid, dn]) => __hk.facit(mid + "-D" + (dn + 1)), [mid, dn]); await p.evaluate(([dn, ans]) => __hk.handling({t: "del", dn, ans}), [dn, f.ans]); } }
  await sleep(4000);
  const loest = await host.evaluate(() => __hk.H.hold[0].r[1].d.filter(d => d.loest).length);
  log("B dele løst uden at stå ved sedlen (afstand til seddel > 250 px):", loest, "af 4");
  /* lås: kode fra døren */
  const k0 = await host.evaluate(mid => __hk.laasKode(mid), mid);
  await team(0)[0].evaluate(k => __hk.handling({t: "kode", tekst: k}), k0); await sleep(3500);
  log("   lås hold 0 åben:", await host.evaluate(() => __hk.H.hold[0].r[1].aaben));
  /* D: spøgelsesfane – en elev fra hold 1 åbner spillet i en ny fane (ny sessionStorage = nyt id) */
  const t1 = team(1), mid1 = H0.hold[1].r[1].mid;
  const ny = await t1[0].context().newPage(); ny.on("pageerror", e => errs.push("fane2 " + e.message)); await ny.goto(LIVE); await join(ny, "E-fane2", kode);
  await vent(host, () => Object.keys(__hk.H.sp).length === 9, null, 20000, "fane 2 med");
  const ghostHold = await host.evaluate(() => __hk.H.hold.findIndex(h => h.med.some(id => __hk.H.sp[id].navn.startsWith("E-fane2"))));
  log("D ny fane ⇒ ekstra spiller på hold", ghostHold, "(9 spillere)");
  const tg = ghostHold === 1 ? t1 : team(ghostHold);
  for (const [j, p] of tg.entries()) await p.evaluate(j => { const L = __hk.layout(), b = L.baser[__hk.mitIdx()]; Object.assign(__hk.ME, {x: b.dx + (b.side === "l" ? 40 : b.side === "r" ? -40 : j * 20 - 30), y: b.dy + (b.side === "t" ? 40 : b.side === "b" ? -40 : j * 20 - 30), vx: 0, vy: 0, tx: null, ty: null, sti: []}); __hk.sendPos(true); }, j);
  await sleep(2500);
  log("   alle rigtige elever ved døren – host vedDoer:", JSON.stringify(await host.evaluate(g => __hk.vedDoer(g), ghostHold)), "(spøgelsesfanen står ikke ved døren ⇒ kodefelt lukket)");
  await ny.close();
  /* C: falsk vært på den offentlige kanal; ny elev kommer bagefter */
  const angCtx = await b.newContext(); await net.attach(angCtx); await angCtx.route("**/angreb.html", r => r.fulfill({contentType: "text/html", body: ANGREB}));
  const ang = await angCtx.newPage(); ang.on("pageerror", e => errs.push("angreb " + e.message)); await ang.goto("http://localhost:8799/angreb.html");
  await ang.evaluate(k => falskVaert(k), kode); await sleep(1500);
  const sen = await side(b, net, LIVE, errs); await join(sen, "Sen", kode);
  let medSen = false; try { await vent(sen, () => __hk.erMed(), null, 20000); medSen = true; } catch (e) {}
  log("C falsk vært: ny elev kommer med?", medSen, "· titel:", await sen.textContent("#ventTitel"), "· låst nøgle = falsk?", await sen.evaluate(() => !!__hk.D.sk.vaertNoegle()));
  /* v3.1: samme angreb, men eleven scanner QR-koden (link med #fp=) */
  const link = (await host.evaluate(() => __hk.elevLink())).replace("?kode=", "?test=1&kode=");
  const sen3 = await side(b, net, link, errs); await join(sen3, "SenQR", kode);
  let med3 = false; try { await vent(sen3, () => __hk.erMed(), null, 20000); med3 = true; } catch (e) {}
  log("C2 falsk vært, elev med QR-link (#fp=): kommer med?", med3);
  await sen.reload(); await sleep(8000);
  log("   efter genindlæsning (samme fane): med?", await sen.evaluate(() => __hk.erMed()).catch(() => "?"));
  const andre = await el[0].evaluate(() => __hk.D.st && __hk.D.st.fase);
  log("   eksisterende elev upåvirket (fase):", andre);
  await ang.evaluate(() => clearInterval(window.__fv));
  /* E: 55 spøgelser via protokollen */
  const nG = await ang.evaluate(k => spoegelser(k, 55, "E1"), kode);
  await sleep(12000);
  const HS = await host.evaluate(() => ({n: Object.keys(__hk.H.sp).length, hold: __hk.H.hold.map(h => h.med.length), doer: __hk.H.hold.map((h, i) => __hk.vedDoer(i))}));
  log("E spøgelser sendt:", nG, "· spillere hos værten:", HS.n, "· holdstørrelser:", HS.hold.join("/"), "· dør hold0:", JSON.stringify(HS.doer[0]));
  const sen2 = await side(b, net, LIVE, errs); await join(sen2, "Sen2", kode);
  let med2 = false; try { await vent(sen2, () => __hk.erMed(), null, 15000); med2 = true; } catch (e) {}
  log("   rigtig elev efter spøgelserne kommer med?", med2);
  log("konsolfejl:", JSON.stringify(errs.slice(0, 6)));
  require("fs").writeFileSync("/tmp/byg3/snyd.out", out.join("\n"));
  await b.close(); srv.close();
})().catch(e => { console.error("AFBRUDT", e); process.exit(1); });
