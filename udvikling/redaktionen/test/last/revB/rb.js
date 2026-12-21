/* Censorens EGEN mock af Supabase Realtime broadcast (uafhængig af projektets mocks).
   - Levering KUN til kanaler, der har fået SUBSCRIBED (subscribe tager 150–600 ms).
   - Tilfældig forsinkelse pr. modtager (lat[0]..lat[1] ms) og bevidst forkert rækkefølge OGSÅ på websocket (reorder=true).
   - Tæller centralt som Supabase: 1 pr. afsendelse + 1 pr. modtager. Log pr. besked: tid, kanaltype, n.
   - net.offline(page) taber alt til/fra en side. net.drop(page) = kanalerne lukkes (som en genindlæsning). */
const {chromium} = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../../../../..");   /* tilpasset: worktree-roden */
const HOLDNAVNE = ["Kommakrigerne", "Punktumpatruljen", "Spørgsmålsjægerne", "Afsnitsagenterne", "Tegnsætterne", "Ordvogterne", "Sætningssmedene", "Kommaklanen", "Udråbsulvene", "Kolonkommandoen", "Bindeordsbanden", "Navnenørderne"];
const MOCK = `(function(){
const CH=new Map(), PG=Math.random().toString(36).slice(2,8); let n=0;
window.__rbIn=(uid,event,payload)=>{const c=CH.get(uid); if(!c||!c._joined) return; for(const h of c._hs) if(h.event===event) try{h.cb({type:"broadcast",event,payload:JSON.parse(payload)})}catch(e){console.error("cb",e)}};
window.__rbStatus=(uid,st)=>{const c=CH.get(uid); if(!c) return; c._joined=st==="SUBSCRIBED"; c._cb&&c._cb(st)};
function createClient(url,key,opts){const persist=!(opts&&opts.auth&&opts.auth.persistSession===false); let mem=null;
 const gs=()=>{if(!persist) return mem; try{return JSON.parse(localStorage.getItem("rb-auth")||"null")}catch(e){return null}};
 const ss=s=>{if(!persist){mem=s;return} s?localStorage.setItem("rb-auth",JSON.stringify(s)):localStorage.removeItem("rb-auth")};
 const cl={channel(name,o){const self=!!(o&&o.config&&o.config.broadcast&&o.config.broadcast.self); const uid=PG+"-"+(++n);
   const ch={_hs:[],_joined:false,_uid:uid,on(t,f,cb){if(t==="broadcast")ch._hs.push({event:f&&f.event,cb});return ch},
    subscribe(cb){ch._cb=cb; window.__rbSub(uid,name,self); return ch},
    send(m){let s; try{s=JSON.stringify(m.payload)}catch(e){return Promise.resolve("error")} return window.__rbSend(uid,name,m.event,s,ch._joined)},
    unsubscribe(){ch._joined=false; window.__rbUnsub(uid); return Promise.resolve("ok")}};
   CH.set(uid,ch); return ch},
  removeChannel(c){if(c){c._joined=false;CH.delete(c._uid);window.__rbUnsub(c._uid)} return Promise.resolve("ok")},
  rpc(fn,p){return window.__rbRpc(fn,p===undefined?{}:p,gs())},
  from(t){const q={select(){return q},order(){return q},then(a,b){return Promise.resolve({data:gs()?[{id:"c8a",name:"8.A",klassetrin:8}]:[],error:null}).then(a,b)}};return q},
  auth:{async getSession(){return{data:{session:gs()},error:null}},async signInWithPassword({email,password}){if(email==="kim@skole.dk"&&password==="hemmelig"){const s={access_token:"j",user:{id:"u",email}};ss(s);return{data:{session:s},error:null}}return{data:{},error:{message:"Invalid login credentials"}}},async signOut(){ss(null);return{error:null}},onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}}}};
 return cl}
window.supabase={createClient};})();`;
const QR = "window.qrcode=function(){return{addData(){},make(){},createSvgTag(){return '<svg></svg>'}}};";

function server(port) {
  const types = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json"};
  const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0].split("#")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {"content-type": types[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(r); });
  return new Promise(res => s.listen(port, () => res(s)));
}
class Net {
  constructor(o = {}) { this.subs = new Map(); this.off = new Set(); this.log = []; this.lat = o.lat || [40, 700]; this.reorder = o.reorder !== false; this.hs = []; this.rpcLog = []; this.tap = null; }
  async attach(ctx) {
    const net = this;
    await ctx.route("**/supabase-js@*/**", r => r.fulfill({contentType: "text/javascript", body: MOCK}));
    await ctx.route("**/qrcode-generator@*/**", r => r.fulfill({contentType: "text/javascript", body: QR}));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.exposeBinding("__rbSub", (src, uid, topic, self) => { setTimeout(() => { if (src.page.isClosed()) return; net.subs.set(uid, {page: src.page, topic, self}); src.page.evaluate(([u]) => window.__rbStatus(u, "SUBSCRIBED"), [uid]).catch(() => {}); }, 150 + Math.random() * 450); });
    await ctx.exposeBinding("__rbUnsub", (src, uid) => { net.subs.delete(uid); });
    await ctx.exposeBinding("__rbSend", (src, uid, topic, event, payload, joined) => net.send(src.page, uid, topic, event, payload, joined));
    await ctx.exposeBinding("__rbRpc", (src, fn, a, sess) => net.rpc(fn, a, sess));
  }
  drop(page) { for (const [u, s] of this.subs) if (s.page === page) this.subs.delete(u); }
  send(page, uid, topic, event, payload, joined) {
    if (this.off.has(page)) return "ok";
    if (this.tap) this.tap(topic, event, payload);
    const rec = [...this.subs].filter(([u, s]) => s.topic === topic && (u !== uid || s.self) && !s.page.isClosed());
    const kind = topic.includes("-p-") ? "privat" : topic.endsWith("-ind") ? "ind" : "hoved";
    let t = "x"; try { t = JSON.parse(payload).t || "x"; } catch (e) {}
    this.log.push({t: Date.now(), kind, n: 1 + rec.length, rest: !joined});
    for (const [u, s] of rec) {
      if (this.off.has(s.page)) continue;
      const d = this.lat[0] + Math.random() * (this.lat[1] - this.lat[0]);
      setTimeout(() => { if (!s.page.isClosed() && !this.off.has(s.page) && this.subs.has(u)) s.page.evaluate(([u, e, p]) => window.__rbIn(u, e, p), [u, event, payload]).catch(() => {}); }, d);
    }
    return "ok";
  }
  rpc(fn, a, sess) {
    this.rpcLog.push({fn, a, sess: !!sess});
    if (fn === "rv_gem_highscore") { if (!sess) return {data: null, error: {message: "permission denied"}}; for (const x of a.p_hold) if (!HOLDNAVNE.includes(x.navn)) return {data: null, error: {message: "ukendt holdnavn"}};
      this.hs = this.hs.filter(r => r.kamp !== a.p_kamp); a.p_hold.forEach(x => this.hs.push({kamp: a.p_kamp, navn: x.navn, klassetrin: a.p_klassetrin, point: x.point, dato: new Date().toISOString()})); return {data: {ok: true}, error: null}; }
    if (fn === "rv_hent_highscore") { const l = this.hs.slice().sort((x, y) => y.point - x.point); return {data: {alle: l.slice(0, 20), uge: l.slice(0, 10)}, error: null}; }
    if (fn === "record_answer") return {data: {}, error: null};
    if (fn === "student_login") return {data: null, error: {message: "nej"}};
    return {data: null, error: {message: "PGRST202 ukendt " + fn}};
  }
  sek(from, to) { const b = new Map(); for (const x of this.log) if (x.t >= from && x.t < to) { const k = Math.floor((x.t - from) / 1000); b.set(k, (b.get(k) || 0) + x.n); } return b; }
  peak(from = 0, to = Infinity, win = 1000) { const l = this.log.filter(x => x.t >= from && x.t < to); let best = 0, j = 0, s = 0, at = 0; for (let i = 0; i < l.length; i++) { s += l[i].n; while (l[i].t - l[j].t >= win) { s -= l[j].n; j++; } if (s > best) { best = s; at = l[i].t; } } return {best, at}; }
  indhold(at) { const k = {}; for (const x of this.log) if (x.t > at - 1000 && x.t <= at) k[x.kind] = (k[x.kind] || 0) + x.n; return k; }
  count(from, to) { let n = 0; for (const x of this.log) if (x.t >= from && x.t < to) n += x.n; return n; }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function side(b, net, url, errs) {
  const ctx = await b.newContext({viewport: {width: 1280, height: 860}}); await net.attach(ctx); const p = await ctx.newPage();
  p.on("pageerror", e => errs.push(url.split("/").pop() + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/fonts|ERR_|net::/.test(m.text())) errs.push(url.split("/").pop() + " console: " + m.text()); });
  p.on("framenavigated", f => { if (f === p.mainFrame()) net.drop(p); });
  await p.goto(url); return p;
}
async function vent(p, fn, arg, ms = 20000, hvad = "") { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await p.evaluate(fn, arg)) return true; } catch (e) {} await sleep(150); } throw new Error("timeout " + (hvad || fn.toString().slice(0, 100))); }
async function vaert(p) {
  await vent(p, () => !document.getElementById("sLogin").hidden || !document.getElementById("sOpret").hidden);
  if (!(await p.isVisible("#sOpret"))) { await p.fill("#em", "kim@skole.dk"); await p.fill("#pw", "hemmelig"); await p.click("#fLogin button[type=submit]"); }
  await p.waitForSelector("#sOpret:not([hidden])"); await sleep(300); await p.click("#bOpret");
  /* opfølgning runde 2 (B7): 5 cifre + 3 tegn ("52709-K3F") */
  await vent(p, () => /^\d{5}$/.test(document.getElementById("kode").textContent) && /^-[A-Z2-9]{3}$/.test(document.getElementById("kodeFp").textContent)); return (await p.textContent("#kode")) + (await p.textContent("#kodeFp"));
}
async function join(p, navn, kode) { await p.fill("#jk", kode); await p.fill("#jn", navn); await p.click("#fJoin button[type=submit]"); }
module.exports = {chromium, server, Net, sleep, side, vent, vaert, join, HOLDNAVNE};
