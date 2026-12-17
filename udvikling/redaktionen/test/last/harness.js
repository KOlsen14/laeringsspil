/* Lasttest-miljø (genbrugt fra reviewerens /home/claude/arbejde/review_hold):  Node-mægler for Supabase Realtime (broadcast) + RPC/DB, delt mellem alle browserkontekster.
   Tæller som Supabase: 1 besked pr. afsendelse + 1 pr. modtager (afsender tæller ikke uden self). */
const {chromium} = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../../../..");
const MOCK = fs.readFileSync(path.join(__dirname, "mock_sb.js"), "utf8");
const QR = "window.qrcode=function(){return{addData(){},make(){},createSvgTag(){return '<svg></svg>'}}};";
const HOLDNAVNE = ["Kommakrigerne", "Punktumpatruljen", "Spørgsmålsjægerne", "Afsnitsagenterne", "Tegnsætterne", "Ordvogterne", "Sætningssmedene", "Kommaklanen", "Udråbsulvene", "Kolonkommandoen", "Bindeordsbanden", "Navnenørderne"];

function server(port) {
  const types = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json"};
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split("?")[0].split("#")[0]);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end("404"); }
    r.writeHead(200, {"content-type": types[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(r);
  });
  return new Promise(res => s.listen(port, () => res(s)));
}

class Net {
  constructor() {
    this.subs = new Map();      // uid → {page, topic, self}
    this.offline = new Set();   // pages
    this.log = [];              // {t, topic, event, n (msgs counted), rest}
    this.raw = [];              // alt indhold, der er sendt (til lækage-tjek)
    this.pair = new Map();
    this.hs = []; this.answers = []; this.rpcLog = [];
    this.latency = [30, 160];
    this.capture = null;        // f(topic,event,payload) – til replay-angreb
  }
  count(from, to) { let n = 0; for (const x of this.log) if (x.t >= from && x.t < to) n += x.n; return n; }
  peak(winMs = 1000, from = 0, to = Infinity) {
    const l = this.log.filter(x => x.t >= from && x.t < to); let best = 0, j = 0, s = 0;
    for (let i = 0; i < l.length; i++) { s += l[i].n; while (l[i].t - l[j].t >= winMs) { s -= l[j].n; j++; } best = Math.max(best, s); }
    return best;
  }
  dropPage(page) { for (const [u, s] of this.subs) if (s.page === page) this.subs.delete(u); }
  async attach(ctx) {
    const net = this;
    await ctx.route("**/supabase-js@*/**", r => r.fulfill({contentType: "text/javascript", body: MOCK}));
    await ctx.route("**/qrcode-generator@*/**", r => r.fulfill({contentType: "text/javascript", body: QR}));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.exposeBinding("__sbSub", (src, uid, topic, self) => { net.subs.set(uid, {page: src.page, topic, self}); return new Promise(r => setTimeout(r, 20 + Math.random() * 60)); });
    await ctx.exposeBinding("__sbUnsub", (src, uid) => { net.subs.delete(uid); });
    await ctx.exposeBinding("__sbSend", (src, uid, topic, event, payload, rest) => net.send(src.page, uid, topic, event, payload, rest));
    await ctx.exposeBinding("__sbRpc", (src, fn, params, sess) => net.rpc(fn, params, sess));
    await ctx.exposeBinding("__sbFrom", (src, table, cols, sess) => ({data: sess && table === "classes" ? [{id: "c8a", name: "8.A", klassetrin: 8}, {id: "c7b", name: "7.B", klassetrin: 7}] : [], error: null}));
    await ctx.exposeBinding("__sbAuth", (src, email, pw) => email === "kim@skole.dk" && pw === "hemmelig" ? {session: {access_token: "jwt-laerer", user: {id: "u-kim", email}}} : {error: {message: "Invalid login credentials"}});
  }
  send(page, uid, topic, event, payload, rest) {
    if (this.offline.has(page)) return "ok";   /* tabt på vej ud */
    if (payload.length > 256 * 1024) return "error";
    const rec = [];
    for (const [u, s] of this.subs) if (s.topic === topic && (u !== uid || s.self) && !s.page.isClosed()) rec.push([u, s]);
    this.log.push({t: Date.now(), topic, event, n: 1 + rec.length, rest});
    this.raw.push({topic, event, payload, from: page});
    if (this.capture) this.capture(topic, event, payload);
    const byPage = new Map();
    for (const [u, s] of rec) {
      if (this.offline.has(s.page)) continue;
      const k = uid + ">" + u, d = this.latency[0] + Math.random() * (this.latency[1] - this.latency[0]);
      const at = rest ? Date.now() + d : Math.max(this.pair.get(k) || 0, Date.now() + d);
      if (!rest) this.pair.set(k, at);
      setTimeout(() => { if (!s.page.isClosed() && !this.offline.has(s.page)) s.page.evaluate(b => window.__sbIn && window.__sbIn(b), [[u, event, payload]]).catch(() => {}); }, at - Date.now());
    }
    return "ok";
  }
  rpc(fn, a, sess) {
    this.rpcLog.push({fn, a, authed: !!sess});
    const ok = data => ({data, error: null}), err = (code, message) => ({data: null, error: {code, message}});
    const want = {student_login: ["p_code", "p_alias", "p_pin"], record_answer: ["p_token", "p_qid", "p_bane", "p_niveau", "p_correct", "p_secs", "p_context"], rv_gem_highscore: ["p_kamp", "p_klassetrin", "p_hold"], rv_hent_highscore: []};
    if (!want[fn]) return err("PGRST202", "Could not find the function public." + fn);
    const ks = Object.keys(a || {}).sort().join(","), wk = want[fn].slice().sort().join(",");
    if (ks !== wk) return err("PGRST202", "Could not find the function public." + fn + "(" + ks + ") in the schema cache");
    if (fn === "student_login") return a.p_code === "4321" && a.p_pin === "1111" ? ok({token: "stok-" + a.p_alias, alias: a.p_alias, klassetrin: 8, lvl: {}, hist: {}}) : err("P0001", "Forkert klassekode, kaldenavn eller kode");
    if (fn === "record_answer") { if (!/^stok-/.test(a.p_token)) return err("P0001", "Ugyldigt login"); if (!/^R[1-8]$/.test(a.p_bane) || ![1, 2, 3].includes(a.p_niveau) || typeof a.p_correct !== "boolean") return err("22023", "ugyldig"); this.answers.push(a); return ok({lvl: a.p_niveau}); }
    if (fn === "rv_gem_highscore") {
      if (!sess) return err("42501", "permission denied for function rv_gem_highscore");
      if (typeof a.p_kamp !== "string" || !a.p_kamp || a.p_kamp.length > 60) return err("P0001", "ugyldig kamp");
      if (![7, 8, 9].includes(a.p_klassetrin)) return err("P0001", "klassetrin skal være 7-9");
      if (!Array.isArray(a.p_hold) || a.p_hold.length < 1 || a.p_hold.length > 12) return err("P0001", "1-12 hold");
      for (const x of a.p_hold) {
        if (!x || !HOLDNAVNE.includes(x.navn)) return err("P0001", "ukendt holdnavn");
        if (!Number.isInteger(x.point) || x.point < 0 || x.point > 10000 || !Number.isInteger(x.laase) || x.laase < 0 || x.laase > 3) return err("P0001", "ugyldige point");
      }
      const dato = new Date().toISOString();
      this.hs = this.hs.filter(r => r.kamp !== a.p_kamp);
      a.p_hold.forEach(x => this.hs.push({kamp: a.p_kamp, navn: x.navn, klassetrin: a.p_klassetrin, point: x.point, laase: x.laase, created: dato, teacher: sess.user.id}));
      return ok({ok: true});
    }
    if (fn === "rv_hent_highscore") {
      const mandag = (() => { const d = new Date(new Date().toLocaleString("en-US", {timeZone: "Europe/Copenhagen"})); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; })();
      const s = l => l.slice().sort((x, y) => y.point - x.point || x.created.localeCompare(y.created)).map(r => ({navn: r.navn, klassetrin: r.klassetrin, point: r.point, dato: r.created.slice(0, 10)}));
      return ok({alle: s(this.hs).slice(0, 20), uge: s(this.hs.filter(r => new Date(r.created) >= mandag)).slice(0, 10)});
    }
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function nyBrowser() { return chromium.launch(); }
async function nySide(browser, net, url, {clock = true, errs} = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
  await net.attach(ctx);
  const page = await ctx.newPage();
  if (clock) await page.clock.install();
  page.on("pageerror", e => errs && errs.push(url + " pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error" && errs && !/fonts|ERR_FAILED|net::/.test(m.text())) errs.push(url + " console: " + m.text()); });
  page.on("framenavigated", f => { if (f === page.mainFrame()) net.dropPage(page); });
  await page.goto(url);
  return page;
}
module.exports = {server, Net, sleep, nyBrowser, nySide, HOLDNAVNE, ROOT};
