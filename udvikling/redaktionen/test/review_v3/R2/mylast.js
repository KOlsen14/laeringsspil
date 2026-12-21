/* (v3.1: kopi af reviewerens test/review_v3/B/last.js – botterne følger nu elevsidens NYE protokol: gulvet kun aktivt med P fra
   denne runde, første position 0–3 s efter ny P, hele klik-stien i én besked, stop straks, ingen besked ved ankomst, n i pos.)
   Censorens lasttest: 1 vært + 2 rigtige LIVE-elevsider + 28 egne bots (samme protokol og sendeholdning som elevsiden,
   men realistisk gang: klik med A*-sti (flere knæk) og piletaster med hyppige retningsskift; ALLE begynder at gå ved rundestart).
   node last.js [tilstand=klik|taster|blandet] [rundeSek] */
const {chromium, server, Net, sleep, side, vent, vaert, join} = require("/tmp/rev2/udvikling/redaktionen/test/last/revB/rb.js");
const MODE = process.argv[2] || "blandet", RS = +(process.argv[3] || 150), N = +(process.argv[4] || 28);
const out = []; const log = (...a) => { const s = a.join(" "); out.push(s); console.log(s); };
const BOT = `<!doctype html><meta charset=utf-8><script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script><script src="/jeopardy/sikker.js"></script><script src="/udvikling/redaktionen/holdkamp_gulv.js"></script><script>
const sb = supabase.createClient("x","y",{auth:{persistSession:false}}); const G = window.GULV; window.RTT=[];
async function bot(kode, navn, mode) {
  const B = {id: Math.random().toString(36).slice(2,12), seq:0, aid:0, st:null, stV:0, P:null, pV:0, aktiv:null, sk: await Sikker.deltager(), med:false, ps:0, me:null, sti:[], sig:"0", sidstPos:0, msS:250, j:1, gn:-1, mode};
  const ch = sb.channel("rvhold-"+kode,{config:{broadcast:{self:false}}}), pc = sb.channel("rvhold-"+kode+"-p-"+B.id,{config:{broadcast:{self:false}}}), ind = sb.channel("rvhold-"+kode+"-ind",{config:{broadcast:{self:false}}});
  let k = Promise.resolve(); const raw = o => { k = k.then(() => B.sk.lukket(B.id,o)).then(m => ind.send({type:"broadcast",event:"m",payload:m})).catch(()=>{}); };
  const send = p => { B.seq++; raw(Object.assign({},p,{seq:B.seq})); };
  const handling = p => { if (B.aktiv) return; B.aid++; B.aktiv = Object.assign({},p,{aid:B.aid,t0:performance.now(),nx:performance.now()+2000+Math.random()*2000}); send(B.aktiv); };
  ch.on("broadcast",{event:"m"},({payload}) => B.sk.bekraeft(payload).then(p => { if (!p || p.t!=="st" || p.v<=B.stV) return; B.stV=p.v; B.st=p; if (!B.hej) { B.hej=true; B.nh=performance.now()+Math.random()*3000; } }));
  pc.on("broadcast",{event:"p"},({payload}) => B.sk.aabnFra(payload).then(p => { if (!p || p.v<=B.pV) return; B.pV=p.v; B.P=p; B.med=true; if (p.pos && p.pos.n!==B.gn) { B.me={x:p.pos.x,y:p.pos.y,vx:0,vy:0,tx:null,ty:null,sti:[]}; B.gn=p.pos.n; B.sig="0"; B.sxy={x:p.pos.x,y:p.pos.y}; B.start=performance.now()+Math.random()*1500; B.foerste=performance.now()+Math.random()*3000; } if (B.aktiv && p.aid>=B.aktiv.aid) { RTT.push(performance.now()-B.aktiv.t0); B.aktiv=null; } }));
  pc.subscribe(); ch.subscribe();
  let np = performance.now()+10000+Math.random()*3000, sidst = performance.now(), L = null, naeste = 0, skift = 0;
  const sig = () => { const me = B.me, m = me.tx!=null ? (me.sti.length ? me.sti[me.sti.length-1] : {x:me.tx,y:me.ty}) : null; return m ? "t"+Math.round(m.x)+","+Math.round(m.y) : (me.vx||me.vy) ? "v"+me.vx.toFixed(2)+","+me.vy.toFixed(2) : "0"; };
  setInterval(() => {
    const t = performance.now(), dt = Math.min(.1,(t-sidst)/1000); sidst = t;
    const runde = B.P && B.P.fase==="runde" && B.st && B.st.fase==="runde" && B.P.runde===B.st.runde && B.me && B.st.gulv;
    if (runde) {
      if (!L || L.k!==B.st.gulv.k || L.seed!==B.st.gulv.seed) L = G.lag(B.st.gulv.k, B.st.gulv.seed);
      const me = B.me, ti = B.st.hold.findIndex(h => h.med.some(x => x.id===B.id));
      if (t > B.start) {
        const tast = B.mode==="taster" || (B.mode==="blandet" && B.id.charCodeAt(0)%2===0);
        if (tast) { if (t > skift) { if (Math.random()<.35) { me.vx=0; me.vy=0; skift = t+3000+Math.random()*9000; } else { const a=[0,1.57,3.14,4.71,.78,2.35][Math.floor(Math.random()*6)]; me.vx=Math.round(Math.cos(a)*100)/100; me.vy=Math.round(Math.sin(a)*100)/100; skift = t+300+Math.random()*900; } } }
        else if (me.tx==null && t > skift) { const mål = Math.random()<.5 && L.sedler[ti] ? L.sedler[ti][Math.floor(Math.random()*4)] : Math.random()<.5 ? L.kister[Math.floor(Math.random()*8)] : {x:L.baser[ti].dx, y:L.baser[ti].dy}; me.sti = G.sti(L, me.x, me.y, mål.x, mål.y); const w = me.sti.shift(); if (w) { me.tx=w.x; me.ty=w.y; } skift = t + 1e9; }
        G.skridt(L, me, dt);
        if (!tast && me.tx==null && skift > t+1e8) skift = t + 5000 + Math.random()*15000;
      }
      const s = sig(), gaar = s!=="0";
      const flyttet = !gaar && B.sxy && Math.hypot(me.x-B.sxy.x, me.y-B.sxy.y) > 4;
      if ((s!==B.sig || (gaar && t-B.sidstPos>2000) || flyttet) && t >= B.foerste) { const cur = Math.max(250, B.st.posMs||250), stop = !gaar && (B.sig!=="0" || flyttet);
        let fremme = false; if (!gaar && B.sig[0]==="t") { const m = B.sig.slice(1).split(",").map(Number); if (Math.hypot(me.x-m[0], me.y-m[1]) < 6) { B.sig = s; B.sxy = {x:m[0], y:m[1]}; fremme = true; } }
        if (!fremme && t-B.sidstPos >= (stop ? 250 : Math.max(250, Math.max(cur,B.msS)*B.j))) { B.sidstPos=t; B.sig=s; B.msS=cur; B.j=.9+Math.random()*.3; B.ps++; B.sxy = {x:me.x, y:me.y}; raw({t:"pos",ps:B.ps,pv:B.pV,seq:B.seq,n:B.gn,g:G.pak(me)}); } }
      if (!naeste) naeste = t+5000+Math.random()*10000;
      if (!B.aktiv && t>naeste) { naeste = t+8000+Math.random()*7000; const P=B.P, bl = m => m.type==="klik" ? m.gaps.map(g => g.click && Math.random()<.3 ? "," : "") : m.words.map(()=>Math.random()<.2);
        const d = (P.dele||[]).find(d => d.m && !d.loest);
        if (Math.random()<.35 && d) handling({t:"del",dn:d.dn,ans:bl(d.m)}); else if (P.opg && P.opg.m && !P.opg.done && P.opg.forsog<1) handling({t:"svar",oid:P.opg.oid,ans:bl(P.opg.m)}); else handling({t:"naeste"}); }
    } else naeste = 0;
    if (B.hej && !B.med && t>B.nh) { B.nh=t+3000+Math.random()*2000; send({t:"hello",navn}); }
    if (B.st && B.st.fase!=="slut" && t>np) { np=t+10000+Math.random()*3000; if (!(runde && t-B.sidstPos<8000)) send({t:"ping",pv:B.pV}); }
    if (B.aktiv && t>B.aktiv.nx) { B.aktiv.nx=t+2000+Math.random()*2000; send(B.aktiv); }
  }, 50);
}
</script>`;
(async () => {
  const srv = await server(+(process.env.PORT||8797)), net = new Net({lat: [40, 500]}), b = await chromium.launch(), errs = [];
  const host = await side(b, net, "http://localhost:"+(process.env.PORT||8797)+"/udvikling/redaktionen/test/holdkamp/vaert.html?test=1&rs=" + RS + "&ts=8&ks=3", errs);
  const kode = await vaert(host);
  const SENDS = []; const os = net.send.bind(net); net.send = (page, uid, topic, event, payload, joined) => { let t="x"; try { t = JSON.parse(payload).t || (topic.endsWith("-ind") ? "enc" : "x"); } catch (e) {} SENDS.push({t: Date.now(), page, topic}); return os(page, uid, topic, event, payload, joined); };
  const bc = await b.newContext(); await net.attach(bc); await bc.route("**/bot.html", r => r.fulfill({contentType: "text/html", body: BOT}));
  const bp = await bc.newPage(); bp.on("pageerror", e => errs.push("bot " + e.message)); await bp.goto("http://localhost:"+(process.env.PORT||8797)+"/bot.html");
  const LIVE = "http://localhost:"+(process.env.PORT||8797)+"/udvikling/redaktionen/test/holdkamp/index.html?test=1";
  const A = await side(b, net, LIVE, errs), Bp = await side(b, net, LIVE, errs);
  const t0 = Date.now();
  await Promise.all([bp.evaluate(([k, n, m]) => Promise.all(Array.from({length: n}, (_, i) => new Promise(r => setTimeout(() => bot(k, "Bot" + i, m).then(r), Math.random() * 2000)))), [kode, N, MODE]), join(A, "Anna", kode), join(Bp, "Bo", kode)]);
  await vent(host, n => Object.keys(__hk.H.sp).length >= n, N + 2, 60000, "30 i lobby");
  const tJ = Date.now(); await sleep(5000);
  log("tilstand:", MODE, "· join-storm spids:", net.peak(t0, tJ + 3000).best);
  /* sørg for at Anna og Bo er på samme hold? ikke nødvendigt – Bo ser alle figurer */
  await host.click("#bHold"); await sleep(1500);
  await host.evaluate(() => { window.__typ = []; const o = window.modtag; window.modtag = p => { try { window.__typ.push([Date.now(), p.t]); } catch (e) {} return o(p); }; });
  const tS = Date.now(); await host.click("#bStart");
  await vent(host, () => __hk.H.fase === "runde", null, 20000); const tR = Date.now();
  /* Anna går med piletaster (skift hvert 0,6–1,5 s); Bo ser Anna – mål afstand mellem Annas sande position og Bos tegning af hende */
  const aId = await A.evaluate(() => __hk.D.id);
  await A.evaluate(() => { const K = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]; let cur = null; setInterval(() => { if (cur) document.dispatchEvent(new KeyboardEvent("keyup", {key: cur})); cur = Math.random() < .25 ? null : K[Math.floor(Math.random() * 4)]; if (cur) document.dispatchEvent(new KeyboardEvent("keydown", {key: cur})); }, 600 + Math.random() * 900); });
  const fejl = []; const tMs = Date.now();
  const sampler = (async () => { while (Date.now() - tMs < Math.min(80, RS - 30) * 1000) { const [a, o, h] = await Promise.all([A.evaluate(() => ({x: __hk.ME.x, y: __hk.ME.y, t: Date.now()})), Bp.evaluate(id => { const o = __hk.AND[id]; return o ? {x: o.dx, y: o.dy} : null; }, aId), host.evaluate(id => { const g = __hk.H.sp[id].g; return {x: g.x, y: g.y}; }, aId)]);
    if (o) fejl.push([Math.hypot(a.x - o.x, a.y - o.y), Math.hypot(a.x - h.x, a.y - h.y)]); await sleep(250); } })();
  await sampler;
  const tM = Date.now();
  const pm = await host.evaluate(() => __hk.posMs());
  const sek = [...net.sek(tR + 5000, tM).values()];
  const pk = net.peak(tR + 5000, tM), pst = net.peak(tS, tR + 5000);
  log("rundestart spids:", pst.best, JSON.stringify(net.indhold(pst.at)));
  log("midt i runden: gns", (net.count(tR + 5000, tM) / ((tM - tR - 5000) / 1000)).toFixed(1), "/s · spids", pk.best, JSON.stringify(net.indhold(pk.at)), "· sek ≥70:", sek.filter(x => x >= 70).length, "· ≥80:", sek.filter(x => x >= 80).length, "· ≥100:", sek.filter(x => x >= 100).length, "af", sek.length, "· posMs", pm);
  const fs_ = fejl.map(x => x[0]).sort((a, b) => a - b), fh = fejl.map(x => x[1]).sort((a, b) => a - b), q = (l, p) => Math.round(l[Math.floor(l.length * p)] || 0);
  log("figurforsinkelse (Anna med piletaster; px, 260 px = 1 s): hos Bo p50", q(fs_, .5), "p90", q(fs_, .9), "max", q(fs_, .999), "· hos værten p50", q(fh, .5), "p90", q(fh, .9), "max", q(fh, .999), "(n=" + fejl.length + ")");
  const rtt = (await bp.evaluate(() => RTT.slice())).sort((a, b) => a - b); log("svartid bots: median", q(rtt, .5), "ms p95", q(rtt, .95));
  { const w = (tM - tR - 5000) / 1000, ind = x => x.t >= tR + 5000 && x.t < tM && x.topic.endsWith("-ind");
    const anna = SENDS.filter(x => ind(x) && x.page === A).length / w, bo = SENDS.filter(x => ind(x) && x.page === Bp).length / w, bots = SENDS.filter(x => ind(x) && x.page === bp).length / w / N;
    const hostS = SENDS.filter(x => x.t >= tR + 5000 && x.t < tM && x.page === host).length / w;
    log("KONTROL afsendelser/s pr. elev midt i runden: Anna (rigtig side, piletaster)", anna.toFixed(2), "· Bo (rigtig side, står stille)", bo.toFixed(2), "· bot-gns", bots.toFixed(2), "· værten", hostS.toFixed(2)); }
  const tE = Date.now(); await host.click("#bNu"); await vent(host, () => __hk.H.fase === "tavle"); await sleep(10000);
  const pe = net.peak(tE, Date.now()); log("rundeslut + tavle + rundestart 2 spids:", pe.best, JSON.stringify(net.indhold(pe.at)));
  await vent(host, () => __hk.H.fase === "runde", null, 20000); const tR2 = Date.now(); await sleep(6000);
  const p2 = net.peak(tR2 - 1000, Date.now()); const typ = await host.evaluate(at => { const k = {}; for (const [t, y] of window.__typ) if (t > at - 1300 && t <= at + 300) k[y] = (k[y] || 0) + 1; return k; }, p2.at); log("rundestart 2 spids:", p2.best, JSON.stringify(net.indhold(p2.at)), "· typer hos værten (±):", JSON.stringify(typ), "· spids", ((p2.at - tR2) / 1000).toFixed(1), "s efter runde 2");
  log("frakoblede:", await host.evaluate(() => Object.values(__hk.H.sp).filter(s => !s.on).length), "· konsolfejl:", JSON.stringify(errs.slice(0, 5)));
  require("fs").writeFileSync("/tmp/rev2_scripts/last_" + MODE + "_" + (N+2) + ".out", out.join("\n"));
  await b.close(); srv.close();
})().catch(e => { console.error("AFBRUDT", e); require("fs").writeFileSync("/tmp/rev2_scripts/last_" + MODE + "_" + (N+2) + ".out", out.join("\n") + "\nAFBRUDT " + e); process.exit(1); });
