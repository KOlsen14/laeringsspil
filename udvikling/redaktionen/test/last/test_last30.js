/* Lasttest (genbrugt fra reviewerens s3_last.js, tilpasset elevsidens nye tider): belastning – 1 vært + 2 rigtige elevsider + 28 lette klienter (samme protokol som index.html) = 30 elever.
   Måler beskeder/sek. som Supabase tæller dem (1 pr. afsendelse + 1 pr. modtager) og værtens svartid. */
const {server, Net, sleep, nyBrowser, nySide} = require("./harness");
const L = require("./lib");
const fs = require("fs");
const N_BOT = +(process.argv[2] || 28), SPREDT = +(process.argv[3] || 2000);
const BOT_HTML = `<!doctype html><meta charset=utf-8><script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script><script src="/jeopardy/sikker.js"></script>
<script>
const sb = supabase.createClient("x", "y", {auth: {persistSession: false}});
window.BOTS = []; window.RTT = [];
async function bot(kode, navn, aktiv) {
  const B = {id: Math.random().toString(36).slice(2, 12), navn, seq: 0, aid: 0, st: null, stV: 0, P: null, pV: 0, aktiv: null, sk: await Sikker.deltager(), med: false};
  BOTS.push(B);
  const ch = sb.channel("rvhold-" + kode, {config: {broadcast: {self: false}}}), pc = sb.channel("rvhold-" + kode + "-p-" + B.id, {config: {broadcast: {self: false}}}), ind = sb.channel("rvhold-" + kode + "-ind", {config: {broadcast: {self: false}}});
  let kaede = Promise.resolve();
  const send = p => { B.seq++; const o = Object.assign({}, p, {seq: B.seq}); kaede = kaede.then(() => B.sk.lukket(B.id, o)).then(m => ind.send({type: "broadcast", event: "m", payload: m})).catch(() => {}); };
  B.handling = p => { if (B.aktiv) return false; B.aid++; B.aktiv = Object.assign({}, p, {aid: B.aid, t0: performance.now(), sidst: performance.now() + 500 + Math.random() * 2000}); send(B.aktiv); return true; };
  /* samme tider som elevsiden (holdkamp_elev.html): hello spredt 0–3 sek. og gensendt hvert 3.–5. sek., ping hvert 10.–13. sek., gensend af svar hvert 2.–4. sek. */
  ch.on("broadcast", {event: "m"}, ({payload}) => B.sk.bekraeft(payload).then(p => { if (!p || p.t !== "st" || p.v <= B.stV) return; B.stV = p.v; B.st = p; B.med = p.hold.some(h => h.med.some(x => x.id === B.id)) || p.vent.some(x => x.id === B.id); if (!B.hej) { B.hej = true; B.naesteHello = performance.now() + Math.random() * 3000; } }));
  pc.on("broadcast", {event: "p"}, ({payload}) => B.sk.aabnFra(payload).then(p => { if (!p || p.v <= B.pV) return; B.pV = p.v; B.P = p; B.med = true; if (B.aktiv && p.aid >= B.aktiv.aid) { RTT.push(performance.now() - B.aktiv.t0); B.aktiv = null; } }));
  pc.subscribe(); ch.subscribe();
  let naestePing = performance.now() + 10000 + Math.random() * 3000;
  setInterval(() => {
    const t = performance.now();
    if (B.hej && !B.med && t > B.naesteHello) { B.naesteHello = t + 3000 + Math.random() * 2000; send({t: "hello", navn}); }
    if (t > naestePing && B.st && B.st.fase !== "slut") { naestePing = t + 10000 + Math.random() * 3000; send({t: "ping", pv: B.pV}); }
    if (B.aktiv && t - B.aktiv.sidst > 2000) { B.aktiv.sidst = t + Math.random() * 2000; send(B.aktiv); }
    /* adfærd i runden: et svar ca. hvert 8.-15. sek. (egen opgave, del eller kode) */
    if (aktiv && B.P && B.P.fase === "runde" && !B.naeste) B.naeste = t + 5000 + Math.random() * 10000;   /* eleven læser først opgaven */
    if (aktiv && B.P && B.P.fase !== "runde") B.naeste = 0;
    if (aktiv && B.P && B.P.fase === "runde" && !B.aktiv && B.naeste && t > B.naeste) {
      B.naeste = t + 8000 + Math.random() * 7000;
      const P = B.P, r = Math.random();
      const blankt = m => m.type === "klik" ? m.gaps.map(g => g.click && Math.random() < .3 ? "," : "") : m.words.map(() => Math.random() < .2);
      const del = (P.dele || []).find(d => d.m && !d.loest);
      if (r < .35 && del) B.handling({t: "del", dn: del.dn, ans: blankt(del.m), sys: 1});
      else if (r < .45 && P.mission && !P.mission.laas.aaben && !P.mission.laas.lukket) B.handling({t: "kode", tekst: "gæt" + Math.floor(Math.random() * 99)});
      else if (P.opg && P.opg.m && !P.opg.done && P.opg.forsog < 1) B.handling({t: "svar", oid: P.opg.oid, ans: blankt(P.opg.m), sys: 1});
      else B.handling({t: "naeste"});
    }
  }, 250);
}
</script>`;

(async () => {
  const srv = await server(8765), net = new Net(), b = await nyBrowser(), errs = [];
  const host = await nySide(b, net, L.BASE + "vaert.html", {errs, clock: false});
  await host.evaluate(() => { window.__lag = []; let s = performance.now(); setInterval(() => { const n = performance.now(); window.__lag.push(n - s - 200); s = n; }, 200); });
  const kode = await L.laererLogin(host);
  const botCtx = await b.newContext(); await net.attach(botCtx);
  await botCtx.route("**/bot.html", r => r.fulfill({contentType: "text/html", body: BOT_HTML}));
  const botPage = await botCtx.newPage(); await botPage.goto("http://localhost:8765/bot.html");
  const ægte = [];
  for (const n of ["Ægte1", "Ægte2"]) { const p = await nySide(b, net, L.BASE + "index.html?kode=" + kode, {errs, clock: false}); ægte.push(p); }
  /* JOIN-STORM: alle 30 trykker "Gå ind" inden for ca. 2 sek. */
  const t0 = Date.now();
  await Promise.all([botPage.evaluate(([kode, n, s]) => Promise.all(Array.from({length: n}, (_, i) => new Promise(r => setTimeout(() => bot(kode, "Bot" + (i + 1), true).then(r), Math.random() * s)))), [kode, N_BOT, SPREDT]),
    ...ægte.map((p, i) => L.elevJoin(p, "Ægte" + (i + 1), kode))]);
  await L.vent(host, n => Object.keys(H.sp).length >= n, N_BOT + 2, 60000, "alle i lobbyen");
  const tJoin = Date.now();
  await sleep(6000);
  const lobbyRo = [Date.now() - 5000, Date.now()];
  const res = {elever: N_BOT + 2};
  res.join = {sek: (tJoin - t0) / 1000, beskeder: net.count(t0, tJoin + 3000), spids1s: net.peak(1000, t0, tJoin + 3000)};
  res.lobbyRo = net.count(lobbyRo[0], lobbyRo[1]) / 5;
  await host.click("#bHold"); await sleep(1500);
  const tS = Date.now();
  await host.click("#bStart");
  await L.vent(host, () => H.fase === "runde", null, 20000);
  const tR = Date.now();
  await sleep(90000);   /* 90 sek. realtid midt i runden */
  const tM = Date.now();
  res.start = {spids1s: net.peak(1000, tS, tR + 5000), beskeder: net.count(tS, tR + 5000)};
  res.runde = {gennemsnit: +(net.count(tR + 5000, tM) / ((tM - tR - 5000) / 1000)).toFixed(1), spids1s: net.peak(1000, tR + 5000, tM)};
  const rtt = (await botPage.evaluate(() => RTT.slice())).sort((a, b) => a - b);
  res.svartid = {n: rtt.length, median: Math.round(rtt[rtt.length >> 1]), p95: Math.round(rtt[Math.floor(rtt.length * .95)]), max: Math.round(rtt[rtt.length - 1])};
  const lag = (await host.evaluate(() => window.__lag)).sort((a, b) => a - b);
  res.vaertForsinkelse = {p50: Math.round(lag[lag.length >> 1]), p99: Math.round(lag[Math.floor(lag.length * .99)]), max: Math.round(lag[lag.length - 1])};
  const HH = await L.H(host);
  res.frakoblet = Object.values(HH.sp).filter(s => !s.on).length;
  res.hold = HH.hold.map(h => h.med.length).join("/");
  res.fordeling = {};
  for (const x of net.log.filter(x => x.t >= tR + 5000 && x.t < tM)) { const k = x.topic.includes("-p-") ? "privat (vært→elev)" : x.topic.endsWith("-ind") ? "ind (elev→vært)" : "hovedkanal (vært→alle)"; res.fordeling[k] = (res.fordeling[k] || 0) + x.n; }
  for (const k in res.fordeling) res.fordeling[k] = +(res.fordeling[k] / ((tM - tR - 5000) / 1000)).toFixed(1);
  /* rundeslut + tavle */
  const tE = Date.now(); await host.click("#bNu"); await L.vent(host, () => H.fase === "tavle"); await sleep(4000);
  res.rundeslut = {spids1s: net.peak(1000, tE, Date.now()), beskeder: net.count(tE, Date.now())};
  res.aegteSerTavle = await ægte[0].isVisible("#sTavle");
  res.errs = errs.slice(0, 5);
  console.log(JSON.stringify(res, null, 1));
  fs.writeFileSync(__dirname + "/res_last_" + (N_BOT + 2) + "_" + SPREDT + ".json", JSON.stringify(res, null, 1));
  const spids = Math.max(res.join.spids1s, res.start.spids1s, res.runde.spids1s, res.rundeslut.spids1s);
  console.log((spids < 80 ? "OK" : "FEJL") + ": højeste spids " + spids + " beskeder/sek. (mål: under 80)" + (res.errs.length ? " · konsolfejl: " + res.errs.join(" | ") : ""));
  if (spids >= 80 || res.errs.length) process.exitCode = 1;
  await b.close(); srv.close();
})().catch(e => { console.error("AFBRUDT", e); process.exit(1); });
