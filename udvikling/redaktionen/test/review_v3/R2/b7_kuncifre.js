const {chromium, server, Net, sleep, side, vent, vaert, join} = require(require("path").join(__dirname, "../../last/revB/rb.js"))   /* opfølgning: tester repoet (rb.js taster nu hele koden "52709-K3F") */;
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
  const srv = await server(8811), net = new Net({lat: [40, 400]}), b = await chromium.launch(), errs = [];
  const host = await side(b, net, "http://localhost:8811/udvikling/redaktionen/test/holdkamp/vaert.html?test=1&rs=240&ts=5&ks=1", errs);
  const kode = await vaert(host); const LIVE = "http://localhost:8811/udvikling/redaktionen/test/holdkamp/index.html?test=1";
  const e1 = await side(b, net, LIVE, errs); await join(e1, "Ærlig", kode); await vent(e1, () => __hk.erMed(), null, 20000);
  const angCtx = await b.newContext(); await net.attach(angCtx); await angCtx.route("**/angreb.html", r => r.fulfill({contentType: "text/html", body: ANGREB}));
  const ang = await angCtx.newPage(); await ang.goto("http://localhost:8811/angreb.html"); await ang.evaluate(k => falskVaert(k), kode); await sleep(1500);
  for (const i of [1,2,3]) { const s = await side(b, net, LIVE, errs); await join(s, "Sen"+i, kode.slice(0,5))   /* kun de 5 cifre */; await sleep(12000);
    console.log("manuel kode, forsøg", i, JSON.stringify(await s.evaluate(() => ({laast: !!(__hk.D.sk && __hk.D.sk.vaertNoegle()), kamp: __hk.D.st && __hk.D.st.kamp, fase: __hk.D.st && __hk.D.st.fase, med: __hk.erMed(), titel: document.getElementById("ventTitel").textContent, jerr: document.getElementById("jerr").textContent})))); }
  console.log("værtens kamp:", await host.evaluate(() => __hk.H.kamp), "· ærlig elev:", await e1.evaluate(() => __hk.D.st && __hk.D.st.kamp), "fejl", errs.slice(0,3));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
