/* Holdkampen mod den RIGTIGE Supabase Realtime (projekt tekstvaerkstedet): live-værtssiden (»Prøv uden login« – gemmer
   ingen highscore) + ca. 25 lette elevklienter med hver sin forbindelse og samme protokol og tider som elevsiden.
   Kører en runde i ca. 2 min. Måler: alle kommer med, ingen frakoblede, kanalstatus (fejl/genforbindelser) og svartid.
   Kør fra udvikling/redaktionen:  node test/test_rigtig_server.js [antal=25] [sek=120]   (kræver net til supabase.co og jsdelivr) */
const {chromium} = require("playwright");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.resolve(__dirname, "../../..");
const N = +(process.argv[2] || 25), SEK = +(process.argv[3] || 120);
const html = fs.readFileSync(path.join(ROOT, "redaktionen/laerer.html"), "utf8");
const SB_URL = html.match(/SB_URL = "([^"]+)"/)[1], SB_KEY = html.match(/SB_KEY = "([^"]+)"/)[1];
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, {"content-type": f.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8"}); r.end(d); }); });
const BOT = `<!doctype html><meta charset=utf-8><script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script><script src="/jeopardy/sikker.js"></script>
<script>
window.STAT = {status: {}, rtt: [], fejl: []};
async function bot(kode, navn) {
  const sb = supabase.createClient(${JSON.stringify(SB_URL)}, ${JSON.stringify(SB_KEY)}, {auth: {persistSession: false}});
  const B = {id: Math.random().toString(36).slice(2, 12), seq: 0, aid: 0, stV: 0, pV: 0, P: null, st: null, aktiv: null, sk: await Sikker.deltager(), med: false};
  const ch = sb.channel("rvhold-" + kode, {config: {broadcast: {self: false}}}), pc = sb.channel("rvhold-" + kode + "-p-" + B.id, {config: {broadcast: {self: false}}}), ind = sb.channel("rvhold-" + kode + "-ind", {config: {broadcast: {self: false}}});
  let kaede = Promise.resolve();
  const send = p => { B.seq++; const o = Object.assign({}, p, {seq: B.seq}); kaede = kaede.then(() => B.sk.lukket(B.id, o)).then(m => ind.send({type: "broadcast", event: "m", payload: m})).then(r => { if (r !== "ok") STAT.fejl.push("send " + r); }).catch(e => STAT.fejl.push(String(e))); };
  const stat = (navn) => (s, err) => { STAT.status[s] = (STAT.status[s] || 0) + 1; if (s !== "SUBSCRIBED") STAT.fejl.push(navn + " " + s + " efter " + Math.round(performance.now() / 1000) + " s" + (err ? ": " + (err.message || err) : "")); };
  ch.on("broadcast", {event: "m"}, ({payload}) => B.sk.bekraeft(payload).then(p => { if (!p || p.t !== "st" || p.v <= B.stV) return; B.stV = p.v; B.st = p; if (!B.hej) { B.hej = true; B.nh = performance.now() + Math.random() * 3000; } }));
  pc.on("broadcast", {event: "p"}, ({payload}) => B.sk.aabnFra(payload).then(p => { if (!p || p.v <= B.pV) return; B.pV = p.v; B.P = p; B.med = true; if (B.aktiv && p.aid >= B.aktiv.aid) { STAT.rtt.push(performance.now() - B.aktiv.t0); B.aktiv = null; } }));
  pc.subscribe(stat("privat")); ch.subscribe(stat("hoved"));
  let np = performance.now() + 10000 + Math.random() * 3000;
  setInterval(() => {
    const t = performance.now();
    if (B.hej && !B.med && t > B.nh) { B.nh = t + 3000 + Math.random() * 2000; send({t: "hello", navn}); }
    if (t > np && B.st && B.st.fase !== "slut") { np = t + 10000 + Math.random() * 3000; send({t: "ping", pv: B.pV}); }
    if (B.aktiv && t > B.aktiv.n) { B.aktiv.n = t + 2000 + Math.random() * 2000; send(B.aktiv); }
    if (B.P && B.P.fase === "runde" && !B.naeste) B.naeste = t + 5000 + Math.random() * 10000;
    if (B.P && B.P.fase === "runde" && !B.aktiv && B.naeste && t > B.naeste && B.P.opg && B.P.opg.m) {
      B.naeste = t + 8000 + Math.random() * 7000; B.aid++;
      const m = B.P.opg.m, ans = m.type === "klik" ? m.gaps.map(g => g.click && Math.random() < .3 ? "," : "") : m.words.map(() => Math.random() < .2);
      B.aktiv = B.P.opg.done || B.P.opg.forsog ? {t: "naeste", aid: B.aid} : {t: "svar", oid: B.P.opg.oid, ans, sys: 1, aid: B.aid};
      B.aktiv.t0 = t; B.aktiv.n = t + 2000 + Math.random() * 2000; send(B.aktiv);
    }
  }, 250);
}
</script>`;
(async () => {
  await new Promise(r => srv.listen(8772, r));
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const br = await chromium.launch(proxy ? {proxy: {server: proxy, bypass: "localhost,127.0.0.1"}} : {});
  const ctx = await br.newContext(); const fejl = [];
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({status: 200, contentType: "text/css", body: ""}));
  const v = await ctx.newPage();
  v.on("console", m => { if (m.type() === "error" || /tenant|rate|limit/i.test(m.text())) fejl.push("vært: " + m.text()); });
  v.on("pageerror", e => fejl.push("vært: " + e.message));
  await v.goto("http://localhost:8772/redaktionen/holdkamp/vaert.html");
  await v.evaluate(() => { localStorage.removeItem("rvhold-vaert"); }); await v.reload();
  await v.waitForSelector("#sLogin:not([hidden]), #sOpret:not([hidden])", {timeout: 20000});
  if (await v.isVisible("#bGaest")) await v.click("#bGaest");
  await v.click("#bOpret");
  await v.waitForFunction(() => /^\d{5}$/.test(document.getElementById("kode").textContent), null, {timeout: 20000});
  const kode = await v.textContent("#kode");
  console.log("Kampkode", kode, "·", N, "klienter mod", SB_URL);
  const b = await ctx.newPage();
  await b.route("**/bot.html", r => r.fulfill({contentType: "text/html", body: BOT}));
  b.on("console", m => { if (m.type() === "error" || /tenant|rate|limit/i.test(m.text())) fejl.push("bot: " + m.text()); });
  await b.goto("http://localhost:8772/bot.html");
  const t0 = Date.now();
  await b.evaluate(([k, n]) => { for (let i = 0; i < n; i++) setTimeout(() => bot(k, "Bot" + (i + 1)), Math.random() * 5000); }, [kode, N]);
  await v.waitForFunction(n => document.getElementById("antal").textContent == n, N, {timeout: 60000});
  const joinSek = (Date.now() - t0) / 1000;
  await v.click("#bHold"); await new Promise(r => setTimeout(r, 2000));
  await v.click("#bStart");
  await v.waitForSelector("#spilTop:not([hidden])", {timeout: 20000});
  await new Promise(r => setTimeout(r, SEK * 1000));
  const host = await v.evaluate(() => ({chips: document.querySelectorAll("#holdene .chip").length, off: document.querySelectorAll("#holdene .chip.off").length}));
  await v.click("#bNu");
  await v.waitForSelector("#tavleBox:not([hidden])", {timeout: 20000});
  const st = await b.evaluate(() => STAT); const rtt = st.rtt.slice().sort((a, c) => a - c);
  const res = {klienter: N, joinSek, paaHold: host.chips, frakoblet: host.off, kanalstatus: st.status, svar: rtt.length, svartidMedian: Math.round(rtt[rtt.length >> 1] || 0), svartidP95: Math.round(rtt[Math.floor(rtt.length * .95)] || 0), fejl: st.fejl.slice(0, 8), konsol: fejl.slice(0, 8)};
  console.log(JSON.stringify(res, null, 1));
  /* en enkelt kanalfejl, som klienten selv genforbinder (SUBSCRIBED igen), er tilladt; frakoblede elever eller TIMED_OUT er ikke */
  const genforbundet = (st.status.SUBSCRIBED || 0) >= 2 * N + (st.status.CHANNEL_ERROR || 0);
  const ok = host.chips === N && host.off === 0 && genforbundet && !st.status.TIMED_OUT && !fejl.length && rtt.length > 0;
  console.log(ok ? "OK – ingen afbrydelser mod den rigtige server" : "FEJL – se ovenfor");
  await br.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error("AFBRUDT", e.message); process.exit(1); });
