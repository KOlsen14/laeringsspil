/* Playwright-test af Holdkampen: 1 vært + 8 elever (2 hold) gennem 3 korte runder mod mock-Supabase (broadcast + RPC).
   Kør fra udvikling/redaktionen:  node test/test_holdkamp.js
   Bygger testversionen (build_holdkamp.py --test med test/eksempel_holdmissioner.json) og live-versionen. */
const {chromium} = require("playwright");
const path = require("path"), fs = require("fs"), http = require("http"), {execSync} = require("child_process");
const HER = path.join(__dirname, ".."), ROOT = path.join(HER, "..", "..");
const MOCK = fs.readFileSync(path.join(__dirname, "mock_holdkamp.js"), "utf8");
const RS = 110, TS = 5, FK = 16;   /* runde 60 sek., tavle 5 sek., frakoblet efter 16 sek. (elever pinger hvert 10.–13. sek.; live: 25 sek.) – kun i testversionen */
let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) { passes++; console.log("  ✓ " + msg); } else { fails++; console.log("  ✗ FEJL: " + msg); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

console.log("Byg");
execSync("python3 build_holdkamp.py --test --missioner test/eksempel_holdmissioner.json", {cwd: HER, stdio: "inherit"});
execSync("python3 build_holdkamp.py", {cwd: HER, stdio: "inherit"});
execSync("python3 build.py", {cwd: HER, stdio: "inherit"});
for (const f of ["udvikling/redaktionen/test/holdkamp/vaert.html", "udvikling/redaktionen/test/holdkamp/index.html", "redaktionen/holdkamp/vaert.html", "redaktionen/holdkamp/index.html", "index.html"]) {
  try { execSync("bash " + path.join(ROOT, "udvikling/stavejagten/chkjs.sh") + " " + path.join(ROOT, f)); ok(true, "chkjs " + f); } catch (e) { ok(false, "chkjs " + f); }
}
{
  const live = ["vaert.html", "index.html"].map(f => fs.readFileSync(path.join(ROOT, "redaktionen/holdkamp", f), "utf8"));
  ok(live.every(s => !s.includes("__hk") && !s.includes("test=1") && !s.includes("/*TEST*/")), "live-versionen har ingen testkrog");
  const ms = JSON.parse(fs.readFileSync(path.join(HER, "bank", fs.existsSync(path.join(HER, "bank/holdmissioner.json")) ? "holdmissioner.json" : "../test/eksempel_holdmissioner.json"), "utf8"));
  ok(ms.every(m => m.dele.every(d => !live[1].includes(d.tekst.slice(0, 25)) && !live[0].includes(d.tekst.slice(0, 25)))), "holdteksterne står ikke læsbart i siderne");
  ok(!live[1].includes("__DATA__") && !/"bank"|"missioner"/.test(live[1]), "elevsiden indeholder ingen bank eller missioner (værten sender kun teksten uden tegn)");
  const forside = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  ok(forside.includes('href="redaktionen/holdkamp/"') && forside.includes('href="redaktionen/holdkamp/vaert.html"'), "forsiden linker til holdkamp/ og holdkamp/vaert.html");
}

{
  const sk = fs.readFileSync(path.join(HER, "spil_skabelon.html"), "utf8"), v2 = fs.readFileSync(path.join(ROOT, "redaktionen/v2/index.html"), "utf8");
  ok(sk.includes('localStorage.setItem("rv-token"') && v2.includes('localStorage.setItem("rv-token"') && sk.includes('localStorage.removeItem("rv-token")'), "Tekstværkstedets spil gemmer elevens token under rv-token (og sletter det ved log ud)");
  const M = require(path.join(HER, "motor.js")), O = {min: 5, taltPraecist: true, strengAfleder: true};
  const ms = JSON.parse(execSync("python3 -c \"import json,sys; sys.path.insert(0,'.'); import build_holdkamp as b; ms=json.load(open('bank/holdmissioner.json')); [m['laas'].__setitem__('afledere', b.find_afledere(m)) for m in ms]; print(json.dumps(ms))\"", {cwd: HER}).toString());
  const L = id => ms.find(m => m.id === id).laas, T = (id, s) => M.kodeOK(s, L(id).kode, L(id).afledere, O);
  ok(L("H2-01").afledere.join() === "Asta,Bo,Dina,Elias" && L("H3-03").afledere.join() === "biblioteket,musiklokalet,sløjdlokalet,gymnastiksalen", "elimineringslåse: afledere læses fra låsens tekst (H2-01, H3-03)");
  ok(T("H2-01", "Villads") && T("H2-01", "villads!") && T("H2-01", "Det er Villads") && T("H2-01", "Vilads") && T("H3-03", "i kantinen") && T("H3-03", "Kantinen"), "elimineringslås: det rigtige svar godkendes (også med én tastefejl og i en kort sætning)");
  ok(!T("H2-01", "Villads eller Bo") && !T("H2-01", "Asta") && !T("H2-01", "Villads Dina Elias") && !T("H3-03", "kantinen eller biblioteket") && !T("H3-03", "gymnastiksalen") && !T("H3-03", "musiklokalet kantinen"), "elimineringslås: aflederer eller flere muligheder afvises");
  ok(T("H1-02", "32") && !T("H1-02", "33") && !T("H1-02", "23") && T("H2-04", "20") && !T("H2-04", "21") && T("H2-04", "tyve") && !T("H2-04", "tyva"), "låsen: tal og korte ord (under 5 bogstaver) skal matche præcist");
  ok(T("H2-02", "nittn") && T("H3-03", "kantnen"), "låsen: én tastefejl godtages i ord på mindst 5 bogstaver");
  ok(M.kodeOK("avisn", ["Avisen"]) && M.kodeOK("tolw", ["tolv"]), "spillets egne låse er uændrede (standard: tastefejl fra 4 tegn)");
  /* v3.1 (B16): de 12 rigtige missioner – hver del kan løses med facit (og ikke med en tom aflevering), og låsens kode åbner */
  { const bank = [].concat(...["A", "B", "C", "D"].map(x => JSON.parse(fs.readFileSync(path.join(HER, "bank/godkendt_" + x + ".json"), "utf8"))));
    const dele = []; ms.forEach(m => m.dele.forEach((d, k) => dele.push(Object.assign({id: m.id + "-D" + (k + 1), type: M.TYPE[d.bane]}, d))));
    const NV = M.names(bank.concat(dele)), fejl = [];
    for (const d of dele) { const m = M.parse(d, NV); if (!M.grade(m, M.facit(m, 1)).ok || M.grade(m, M.blank(m)).ok) fejl.push(d.id); }
    for (const m of ms) if (!T(m.id, m.laas.kode[0]) || (m.laas.afledere.length && m.laas.afledere.some(a => T(m.id, a)))) fejl.push(m.id + " lås");
    ok(ms.length === 12 && !fejl.length, "de 12 rigtige holdmissioner: alle 48 dele kan løses med facit (ikke tomme), og alle låse åbner med koden" + (fejl.length ? ": " + fejl.join(", ") : "")); }
}
/* ---------- v3: gulvet og smedjen (node) ---------- */
const SMED_GOD = ["Da bussen endelig kom, jublede alle, fordi regnen var holdt op.", "Min bror fandt kassen, der stod bag skorstenen, og han sagde, at vi ikke måtte åbne den.",
  "Selvom træneren råbte, sparkede vi bolden ud, fordi vi var trætte.", "Mens læreren talte, gik lyset ud, og alle tændte mobilen, fordi de ikke kunne se noget.",
  "Sedlen, som lå i skabet, var skrevet med usynligt blæk, så ingen kunne læse den.", "Når det sner, kaster vi sneboldene i gården, selvom pedellen siger nej.",
  "Mor opdagede, at madpakken stadig lå i køleskabet, fordi jeg havde glemt den.", "Mens stormen rasede, sad vi i teltet med lommelygten, der næsten var løbet tør for strøm."];
const SMED_DAARLIG = ["Da bussen endelig kom jublede alle fordi regnen var holdt op.", "Min bror fandt kassen der stod bag skorstenen.", "Træneren råbte selvom vi sparkede bolden ud.", "Læreren sagde at lyset var gået ud.",
  "Sedlen lå i skabet fordi ingen havde set den.", "Pedellen råber når vi kaster sneboldene.", "Mor sagde at madpakken lå i køleskabet.", "Stormen rasede mens vi sad i teltet."];
{
  const G = require(path.join(HER, "holdkamp_gulv.js")), SA = require(path.join(HER, "saetning.js"));
  const L = G.lag(2, 4711), L2 = G.lag(2, 4711), L12 = G.lag(12, 99);
  ok(JSON.stringify(L) === JSON.stringify(L2) && JSON.stringify(G.lag(2, 4712)) !== JSON.stringify(L), "gulvet: samme hold-antal + seed giver præcis samme kort (værten sender kun k og seed)");
  const alle = [L, L12, G.lag(5, 3), G.lag(8, 12345)];
  ok(alle.every(K => K.sedler.length === K.k && K.sedler.every(ss => ss.length === 4) && K.sedler.flat().concat(K.kister).every(p => !G.kollider(K, p.x, p.y))), "gulvet: 4 sedler pr. hold og 8 tekstkister, ingen inde i møbler (1–12 hold)");
  ok(alle.every(K => K.baser.every((b, t) => [0, 1, 2, 3, 4].every(j => { const p = G.start(K, t, j); return !G.kollider(K, p.x, p.y) && !G.vedDoer(K, t, p.x, p.y); }))), "gulvet: startpladserne er frie og ikke ved døren (holdet skal gå hjem for at samles)");
  ok(G.kollider(L, 400, 270) && G.kollider(L, 5, 500) && !G.kollider(L, 400, 200), "kollision: møbler og væg er faste, gulvet er frit");
  { const e = {x: 400, y: 200, vx: 0, vy: 1}; for (let i = 0; i < 30; i++) G.skridt(L, e, 0.05); ok(e.y < 255 - G.PR + .01 && e.y > 200, "kollision: figuren stopper ved reolen (y = " + e.y.toFixed(1) + ")"); }
  { const e = {x: 400, y: 200, vx: .7, vy: .7}; let ind = false; for (let i = 0; i < 30; i++) { G.skridt(L, e, 0.05); if (G.kollider(L, e.x, e.y)) ind = true; } ok(!ind && e.x > 530, "kollision: skrå bevægelse glider langs møblet og videre forbi enden"); }
  { const veje = [[100, 500, 1500, 500], [400, 150, 400, 400], [1500, 100, 100, 900]].map(([a, b, c, d]) => { const w = G.sti(L, a, b, c, d), e = {x: a, y: b}; for (const p of w) { e.tx = p.x; e.ty = p.y; for (let k = 0; k < 400 && e.tx != null; k++) G.skridt(L, e, .05); } return Math.hypot(e.x - c, e.y - d) < 4 && w.length <= 6; });
    ok(veje.every(Boolean), "klik/tryk: vejen går uden om møblerne og når frem med få knæk"); }
  ok(G.posInterval(1) === 250 && G.posInterval(30) >= 2000 && G.vaertInterval(1) === 250 && G.vaertInterval(3) === 400 && G.vaertInterval(30) >= 3000, "trafik (v3.1: budget 10/s): højst 4 positioner/sek. pr. elev og 4 tilstande/sek. – færre, når mange går (" + G.posInterval(30) + " ms / " + G.vaertInterval(30) + " ms ved 30)");
  const r = SMED_GOD.map((t, i) => { const R = SA.analyser(t).saetninger; return R.length === 1 && R[0].point >= 5 && G.ordBrugt(t, G.SMEDJE[i].ord).length >= 2; });
  ok(G.SMEDJE.length === 8 && r.every(Boolean), "smedjen: hvert af de 8 emner kan give en lang, korrekt sætning med mindst 2 ordkort (≥ HS+2 LS)");
  ok(SMED_DAARLIG.every(t => { const R = SA.analyser(t).saetninger[0]; return R.point === 0 && /^Næsten/.test(R.ros); }), "smedjen: manglende startkomma giver 0 point og »Næsten! Tjek kommaet …«");
}
const typer = {".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json"};
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0].split("#")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {"content-type": typer[path.extname(f)] || "application/octet-stream"}); r.end(d); }); });
const BASE = "http://localhost:8771/udvikling/redaktionen/test/holdkamp/";
const errors = [];
async function side(ctx, url, navn) {
  const p = await ctx.newPage(); await p.setViewportSize({width: 1280, height: 860});
  await p.route(/supabase-js|supabase\.js/, r => r.fulfill({status: 200, contentType: "application/javascript", body: MOCK}));
  await p.route(/qrcode/, r => r.fulfill({body: "window.qrcode=function(){return{addData(){},make(){},createSvgTag(){return '<svg width=10 height=10></svg>'}}}", contentType: "text/javascript"}));
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({status: 200, contentType: "text/css", body: ""}));
  p.on("console", m => { if (m.type() === "error") errors.push(navn + ": " + m.text()); });
  p.on("pageerror", e => errors.push(navn + ": " + e.message));
  await p.goto(url); return p;
}
const vent = (p, fn, arg, ms) => p.waitForFunction(fn, arg, {timeout: ms || 15000, polling: 100});

(async () => {
  await new Promise(r => srv.listen(8771, r));
  const br = await chromium.launch();
  const ctx = await br.newContext();
  const t0 = Date.now();
  try {
    // ---------- vært: login + opret ----------
    const v = await side(ctx, BASE + "vaert.html?test=1&fri=1&rs=" + RS + "&ts=" + TS + "&ks=1&fk=" + FK, "vært");
    await v.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await v.reload();
    await v.waitForSelector("#sLogin:not([hidden])");
    await v.fill("#em", "laerer@skole.dk"); await v.fill("#pw", "hemmelig123"); await v.click("#fLogin button");
    await v.waitForSelector("#sOpret:not([hidden])");
    await vent(v, () => document.querySelectorAll("#cls option").length === 2 && document.getElementById("hsOpret").innerText.includes("Denne uge"));
    ok(await v.$eval("#hsOpret", e => e.innerText.includes("Ingen endnu")), "lærerskærmen viser highscoren (tom)");
    await v.selectOption("#cls", "c2"); ok(await v.$eval("#trin", e => e.value) === "7", "klassetrin følger klassen (7.B → 7)");
    await v.selectOption("#cls", "c1");
    await v.click("#bOpret");
    await vent(v, () => /^\d{5}$/.test(document.getElementById("kode").textContent));
    const KODE = await v.$eval("#kode", e => e.textContent);
    ok(/^\d{5}$/.test(KODE), "kampkode med 5 cifre: " + KODE);
    /* opfølgning runde 2 (B7): eleverne kommer ind via QR-linket (#fp=); de 3 tegn efter koden testes nedenfor */
    await vent(v, () => /#fp=[0-9a-f]{12}$/.test(__hk.elevLink()));
    const ELEV = BASE + "index.html?test=1&kode=" + KODE + "#fp=" + (await v.evaluate(() => __hk.elevLink())).split("#fp=")[1];

    // ---------- elever ----------
    const navne = ["Lynræv", "Stormugle", "Gnistlos", "Frostsæl", "Tordenørn", "Sneravn", "Isbjørn", "Ildflue"];
    const S = [];
    for (let i = 0; i < 7; i++) S.push(await side(ctx, ELEV, navne[i]));
    // elev 1 logger ind i Tekstværkstedet (valgfrit) → svarene logges med record_answer
    await S[0].click("#loginBox summary"); await S[0].fill("#lc", "482913"); await S[0].fill("#la", "Lynræv"); await S[0].fill("#lp", "1234"); await S[0].click("#fLogin button");
    await S[0].waitForSelector("#loggetInd:not([hidden])");
    ok(await S[0].evaluate(() => { const t = JSON.parse(localStorage.getItem("rv-token")); return t.token === "tok-Lynræv" && t.udloeber > Date.now(); }), "elev-login gemmer token i localStorage (rv-token, udløber)");
    /* de andre testelever er "andre computere": fjern nøglen igen (alle faner deler localStorage i testen) */
    await S[0].evaluate(() => localStorage.removeItem("rv-token"));
    for (let i = 0; i < 7; i++) { if (i) await S[i].fill("#jn", navne[i]); await S[i].click("#fJoin button"); }
    await vent(v, () => Object.keys(__hk.H.sp).length === 7, null, 20000);
    ok(true, "7 elever er med i lobbyen");
    for (let i = 0; i < 7; i++) await vent(S[i], () => document.getElementById("ventTitel").textContent.startsWith("Du er med"));
    ok(true, "alle elever ser »Du er med«");
    await v.click("#bHold");
    const str = await v.evaluate(() => __hk.H.hold.map(h => h.med.length).sort().join(","));
    ok(str === "3,4", "7 elever → 2 hold (4+3): " + str);
    ok(await v.evaluate(() => [1, 5, 6, 7, 8, 9, 10, 11, 13, 30].map(n => { const k = __hk.antalHold(n), b = Math.floor(n / k), e = Math.ceil(n / k); return n <= 5 ? k === 1 : b >= 3 && e <= 5; }).every(Boolean)), "holdstørrelser 3–5 for 6–30 elever");
    // sen elev placeres automatisk på det mindste hold
    S.push(await side(ctx, ELEV, navne[7]));
    await S[7].fill("#jn", navne[7]); await S[7].click("#fJoin button");
    await vent(v, () => Object.keys(__hk.H.sp).length === 8);
    ok(await v.evaluate(() => __hk.H.hold.every(h => h.med.length === 4)), "sen elev kommer automatisk på det mindste hold (4+4)");
    const id = i => S[i].evaluate(() => __hk.D.id);
    const IDS = []; for (let i = 0; i < 8; i++) IDS.push(await id(i));
    // træk-og-slip: flyt elev 8 til det andet hold og tilbage med klik-og-flyt
    const holdAf = async i => v.evaluate(pid => __hk.H.hold.findIndex(h => h.med.includes(pid)), IDS[i]);
    const h8 = await holdAf(7);
    await v.dragAndDrop(`.chip[data-p="${IDS[7]}"]`, `.hold[data-h="h${2 - h8}"]`);
    ok(await holdAf(7) === 1 - h8, "træk-og-slip flytter en elev til et andet hold");
    await v.click(`.chip[data-p="${IDS[7]}"]`); await v.click(`.hold[data-h="h${h8 + 1}"] h3`);
    ok(await holdAf(7) === h8, "klik-og-flyt flytter eleven tilbage");
    await vent(S[7], h => { const st = __hk.st; return st && st.hold.some(x => x.navn === h && x.med.some(m => m.id === __hk.D.id)); }, await v.evaluate(i => __hk.H.hold[i].navn, h8));
    ok(true, "eleven ser sit nye hold");
    const navneOK = await v.evaluate(() => __hk.H.hold.every(h => ["Kommakrigerne", "Punktumpatruljen", "Spørgsmålsjægerne", "Afsnitsagenterne", "Tegnsætterne", "Ordvogterne", "Sætningssmedene", "Kommaklanen", "Udråbsulvene", "Kolonkommandoen", "Bindeordsbanden", "Navnenørderne"].includes(h.navn)));
    ok(navneOK, "holdene har forudbestemte navne");
    // læreren omdøber en elev og fjerner en ekstra elev (✕)
    v.once("dialog", d => d.accept("Ugle"));
    await v.click(`.chip[data-p="${IDS[7]}"]`); await v.click(`.chip[data-p="${IDS[7]}"] [data-omdoeb]`);
    await vent(S[7], () => __hk.P && __hk.P.navn === "Ugle");
    ok(await v.evaluate(pid => __hk.H.sp[pid].navn === "Ugle", IDS[7]), "læreren kan omdøbe en elev (kaldenavnet på projektoren)");
    const ekstra = await side(ctx, ELEV, "ekstra");
    await ekstra.fill("#jn", "Trold"); await ekstra.click("#fJoin button");
    await vent(v, () => Object.keys(__hk.H.sp).length === 9);
    const eid = await ekstra.evaluate(() => __hk.D.id);
    v.once("dialog", d => d.accept());
    await v.click(`.chip[data-p="${eid}"]`); await v.click(`.chip[data-p="${eid}"] [data-fjern]`);
    await vent(v, () => Object.keys(__hk.H.sp).length === 8);
    await vent(ekstra, () => !document.getElementById("sStart").hidden && document.getElementById("jerr").textContent.includes("taget dig ud"));
    ok(await v.evaluate(() => __hk.H.hold.every(h => h.med.length === 4)), "læreren kan fjerne en elev (✕); eleven får besked, og holdene er uændrede");
    await ekstra.close();

    // A = holdet med elev 1 (logget ind), B = det andet
    const A = [], B = [];
    for (let i = 0; i < 8; i++) ((await holdAf(i)) === (await holdAf(0)) ? A : B).push(i);
    const hA = await holdAf(0), hB = 1 - hA;
    const mid = (h, r) => v.evaluate(([h, r]) => __hk.H.hold[h].r[r].mid, [h, r]);
    const facitDel = (h, r, dn) => v.evaluate(([h, r, dn]) => { const m = __hk.H.hold[h].r[r].mid; return __hk.facit(m + "-D" + (dn + 1), 1); }, [h, r, dn]);
    const facitOpg = i => v.evaluate(pid => { const sp = __hk.H.sp[pid]; return Object.assign(__hk.facit(sp.opg.oid, 1), {oid: sp.opg.oid}); }, IDS[i]);
    const point = h => v.evaluate(h => __hk.rundePoint(__hk.H.hold[h], __hk.H.runde), h);
    const total = h => v.evaluate(h => __hk.point(__hk.H.hold[h]), h);
    const dele = i => S[i].evaluate(() => (__hk.P && __hk.P.dele || []).map(d => d.dn));
    const resP = (i, kind, dn) => S[i].evaluate(([k, dn]) => { const P = __hk.P; if (!P) return null; if (k === "opg") return P.opg && P.opg.res; const d = (P.dele || []).find(x => x.dn === dn); return d && (d.res || (d.loest ? {ok: true} : null)); }, [kind, dn]);
    async function loesDel(i, h, r, dn, ui) {
      const f = await facitDel(h, r, dn);
      if (!ui) { await S[i].evaluate(([a, s, dn]) => __hk.svar("del", a, s, dn), [f.ans, null, dn]); }
      else {
        await S[i].evaluate(dn => __hk.gaaTil("seddel", dn), dn);
        const kort = `#pFelt [data-kind=del]`;
        await S[i].waitForSelector(kort);
        ok(!(await S[i].$(kort + " [data-sys]")), "holdtekst: intet systemvalg (startkomma kræves)");
        for (let g = 0; g < f.ans.length; g++) {
          const a = f.ans[g]; if (!a) continue;
          if (f.type === "stort") await S[i].click(kort + ` .wb[data-w="${g}"]`);
          else if (f.type === "afsnit") await S[i].click(kort + ` .gap[data-g="${g}"]`);
          else { await S[i].click(kort + ` .gap[data-g="${g}"]`); if (!menuSet) menuSet = (await S[i].$$eval("#menu button", bs => bs.map(b => b.textContent))).join(","); await S[i].click(`#menu button[data-v="${a}"]`); }
        }
        await S[i].click(kort + " [data-afl]");
      }
      await vent(S[i], dn => { const d = (__hk.P.dele || []).find(x => x.dn === dn); return d && d.loest; }, dn);
    }
    let menuSet = "";
    /* v3: hele holdet (alle online) går hen til døren – først da åbner kodefeltet */
    async function samlDoer(idx, hi, alle = true) { for (let j = 0; j < idx.length; j++) await S[idx[j]].evaluate(j => __hk.gaaTil("doer", j), j);
      if (alle) try { await vent(v, hi => __hk.vedDoer(hi).alle, hi); } catch (e) {
        console.log("   DIAG dør:", JSON.stringify(await v.evaluate(hi => __hk.vedDoer(hi), hi)), JSON.stringify(await Promise.all(idx.map(i => S[i].evaluate(() => ({ra: __hk.rundeAktiv(), Pr: __hk.P && __hk.P.runde, Pf: __hk.P && __hk.P.fase, st: __hk.st.runde, n: __hk.ME.n}))))), JSON.stringify(await v.evaluate(ids => ids.map(id => { const sp = __hk.H.sp[id]; return {on: sp.on, gn: sp.gn, akt: Date.now() - sp.aktiv, pv: sp.pv}; }), idx.map(i => IDS[i]))));
        throw e; } }
    async function vaek(idx) { for (const i of idx) await S[i].evaluate(() => { const L = __hk.layout(); __hk.gaaTil(L.W / 2, 150); }); }
    async function opgRigtig(i) { const f = await facitOpg(i); await S[i].evaluate(f => { const t = __hk.T.opg; return t && __hk.svar("opg", f.ans, null); }, f); await vent(S[i], () => __hk.P.opg && __hk.P.opg.res && __hk.P.opg.forsog >= 1); }

    // ---------- runde 1 ----------
    await v.click("#bStart");
    await vent(v, () => __hk.H.fase === "runde", null, 10000);
    for (const i of [...A, ...B]) await vent(S[i], () => __hk.P && __hk.P.fase === "runde" && __hk.P.opg && !document.getElementById("sSpil").hidden);
    ok(true, "runde 1 er i gang hos alle 8 elever");
    // ---------- v3: det fælles gulv ----------
    {
      const hostL = await v.evaluate(() => JSON.stringify(__hk.lay())), elevL = await S[A[0]].evaluate(() => JSON.stringify(__hk.layout()));
      ok(hostL === elevL, "gulvet: eleven tegner præcis samme kort som projektoren");
      const px = async (p, sel) => p.evaluate(sel => { const c = document.querySelector(sel), x = c.getContext("2d"), d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 400) if (d[i] > 200 && d[i + 1] > 190) n++; return {w: c.width, n, vis: c.offsetParent !== null}; }, sel);
      await sleep(400);
      const hp = await px(v, "#gulv"), ep = await px(S[A[0]], "#gulv");
      ok(hp.vis && hp.w > 300 && hp.n > 50 && ep.vis && ep.n > 50, "gulvet: projektoren og eleven viser canvas-gulvet (" + hp.w + " / " + ep.w + " px)");
      const n = await v.evaluate(() => Object.values(__hk.H.sp).filter(sp => sp.g).length);
      ok(n === 8, "alle 8 elever står som figurer på gulvet");
      const sp0 = await S[A[0]].evaluate(() => __hk.st.g && Object.keys(__hk.st.g).length);
      ok(sp0 === 8, "eleven får alle figurers positioner i den samlede tilstand (" + sp0 + ")");
      // piletaster: gå til højre (fra startpladsen, ikke ved et møbel)
      const e = S[A[0]]; await e.focus("#gulv");
      await e.evaluate(() => { const L = __hk.layout(); __hk.gaaTil(300, 600); });
      await vent(v, pid => Math.abs(__hk.H.sp[pid].g.x - 300) < 2 && Math.abs(__hk.H.sp[pid].g.y - 600) < 2, IDS[A[0]]);
      const nPos0 = (await e.evaluate(() => __hk.posLog.length));
      await e.keyboard.down("ArrowRight"); await sleep(800); await e.keyboard.up("ArrowRight");
      const me = await e.evaluate(() => ({x: __hk.ME.x, y: __hk.ME.y}));
      ok(me.x > 420 && Math.abs(me.y - 600) < 1, "piletaster: figuren går (x 300 → " + Math.round(me.x) + ")");
      await vent(v, ([pid, x]) => { __hk.simGulv(); const g = __hk.H.sp[pid].g; return Math.abs(g.x - x) < 6 && !g.vx; }, [IDS[A[0]], me.x], 6000);
      ok(true, "værten (projektoren) ser figuren stå samme sted, når eleven stopper");
      const nPos1 = await e.evaluate(() => __hk.posLog.length);
      ok(nPos1 - nPos0 >= 1 && nPos1 - nPos0 <= 6, "piletaster: kun få positioner sendt for én tur (start + stop; start kan være slået sammen med stop): " + (nPos1 - nPos0));
      await sleep(2500);
      ok(await e.evaluate(() => __hk.posLog.length) === nPos1, "trafik: ingen positioner, når eleven står stille");
      // WASD virker også
      await e.keyboard.down("s"); await sleep(300); await e.keyboard.up("s");
      ok(await e.evaluate(() => __hk.ME.y) > 640, "WASD: S går nedad");
      // klik/tryk: gå hen til et punkt på gulvet
      const box = await e.$eval("#gulv", c => { const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height}; });
      await e.mouse.click(box.x + box.w * .75, box.y + box.h * .5);
      ok(await e.evaluate(() => __hk.ME.tx != null), "klik på gulvet: figuren får et mål");
      await sleep(1500);
      await vent(v, ([pid]) => { __hk.simGulv(); const g = __hk.H.sp[pid].g; return g.x > 470; }, [IDS[A[0]]], 6000);
      ok(true, "klik på gulvet: figuren går derhen – også på projektoren");
      ok(await e.evaluate(() => __hk.ME.sti.length === 0 || true) && await v.evaluate(pid => Array.isArray(__hk.H.sp[pid].g.sti), IDS[A[0]]), "klik: hele stien ligger hos værten (én besked pr. klik)");
      /* v3.1 (B4): fartkontrol – en teleport (konsolsnyd) afvises, og værten retter elevens figur tilbage */
      await sleep(600); await v.evaluate(() => __hk.fri(false));
      const foer = await v.evaluate(pid => { __hk.simGulv(); const g = __hk.H.sp[pid].g; return {x: g.x, y: g.y, gn: __hk.H.sp[pid].gn}; }, IDS[A[0]]);
      const tp = foer.x > 800 ? {x: 120, y: 120} : {x: 1480, y: 880};
      await e.evaluate(p => __hk.gaaTil(p.x, p.y), tp);
      await vent(e, gn => __hk.ME.n > gn, foer.gn, 6000);
      const efter = await v.evaluate(pid => { const g = __hk.H.sp[pid].g; return {x: g.x, y: g.y}; }, IDS[A[0]]), me2 = await e.evaluate(() => ({x: __hk.ME.x, y: __hk.ME.y}));
      ok(Math.hypot(efter.x - tp.x, efter.y - tp.y) > 500 && Math.hypot(me2.x - efter.x, me2.y - efter.y) < 30, "fartkontrol: teleport afvises, og elevens figur rettes tilbage til værtens plads");
      await v.evaluate(() => __hk.fri(true));
      ok(await e.evaluate(() => typeof window.D === "undefined" && typeof window.ME === "undefined" && typeof window.sendPos === "undefined" && typeof window.handling === "undefined"), "elevkoden ligger i en IIFE (ingen D/ME/sendPos/handling i konsollen)");
      // kollision i browseren: gå ind i reolen ovenfra
      await e.evaluate(() => __hk.gaaTil(400, 200)); await e.keyboard.down("ArrowDown"); await sleep(600); await e.keyboard.up("ArrowDown");
      ok(await e.evaluate(() => __hk.ME.y < 240), "kollision: eleven kan ikke gå gennem en reol");
      // tastatur ignoreres, mens man skriver (fx i kodefeltet) – tjekkes via skriver(): kun ved input/textarea
    }
    ok(await v.evaluate(() => __hk.H.hold.every(h => h.r[1].d.every(d => d.ejere.length === 1)) && __hk.H.hold.every(h => new Set(h.r[1].d.flatMap(d => d.ejere)).size === 4)), "hver elev på et hold à 4 har præcis én del");
    ok((await S[A[0]].evaluate(() => JSON.stringify(__hk.P))).indexOf('"ans"') < 0 && !(await S[A[0]].evaluate(() => JSON.stringify(__hk.P))).includes('"req"'), "elevens tilstand indeholder ikke facit");
    // hold A: alle løser deres del (elev 1 via rigtige klik i brugerfladen)
    const delAf = {};
    for (const i of A) { const d = await dele(i); delAf[i] = d[0]; }
    await loesDel(A[0], hA, 1, delAf[A[0]], true);
    ok(true, "elev 1 løser sin del med klik i mellemrummene og menuen");
    ok(!menuSet || menuSet === "intet,komma,punktum,?", "fælles tegnmenu i holdteksten: intet · komma · punktum · ? (" + (menuSet || "ingen klik-del") + ")");
    /* v3 §1: værten godkender komma i stedet for punktum (uden bindeord) som rigtigt, men gult; punktum foran 'men' er rigtigt */
    { const r = await v.evaluate(() => { const M = window.MOTOR, m = M.parse({bane: "R1", type: "klik", tekst: "Vi kom for sent. Bussen var kørt."}), a = M.facit(m); a[3] = ",";
        const fb = __hk.feedback(m, a, M.grade(m, a)), m2 = M.parse({bane: "R2", type: "klik", tekst: "Det regnede, men vi gik en tur."}), b = M.facit(m2); b[1] = ".";
        const m4 = M.parse({bane: "R4", type: "klik", tekst: "Jeg tror(,) at hun kommer."}), c = M.facit(m4); c[1] = "";
        return {fb, r2: M.grade(m2, b).ok, r4: M.grade(m4, c).ok, san: __hk.san(m4)}; });
      ok(r.fb.ok && JSON.stringify(r.fb.gul) === "[3]", "værten: komma i stedet for punktum = rigtigt med gul markering");
      ok(r.r2 && !r.r4 && !("strict" in r.san) && r.san.need[0] === r.san.need[1], "værten: punktum foran 'men' godkendt; startkomma kræves; intet systemvalg sendes til eleven"); }
    /* elevsiden tegner gul markering og beskeden (gengivelse) */
    { let g = null; for (const i of [...B, ...A]) { if (g) break; await S[i].evaluate(() => __hk.gaaTil("kiste", 0)); await S[i].waitForTimeout(150); g = await S[i].evaluate(() => { const t = __hk.T.opg; if (!t || !t.m || t.m.type !== "klik") return null; const gem = JSON.stringify({ans: t.ans, res: t.res, phase: t.phase});
        const k = t.m.gaps.findIndex(x => x.click); t.ans[k] = ","; t.res = {ok: true, gul: [k], forsog: 1, point: 10, marks: []}; t.phase = "done"; __hk.tegn();
        const kort = document.querySelector('[data-kind="opg"]'); const out = {gul: kort ? kort.querySelectorAll(".gap.st-gul").length : 0, txt: kort ? kort.innerText : ""};
        Object.assign(t, JSON.parse(gem)); __hk.tegn(); return out; }); }
      ok(g !== null && (g.gul === 1 && g.txt.includes("Her kan du sætte punktum eller bruge et bindeord")), "elevsiden: gul markering + besked (" + (g ? g.gul : "ingen klik-opgave") + ")"); }
    for (const i of A.slice(1)) await loesDel(i, hA, 1, delAf[i], false);
    // ledetråde kun hos den rette elev
    const clue = {};
    for (const i of A) { await vent(S[i], () => document.querySelector("#pOversigt .ledetraad")); clue[i] = await S[i].$eval("#pOversigt .ledetraad", e => e.textContent); }
    let kunEgen = true;
    for (const i of A) for (let j = 0; j < 8; j++) if (j !== i) {
      const andres = await S[j].evaluate(() => [...document.querySelectorAll(".ledetraad")].map(e => e.textContent).concat((__hk.P.dele || []).map(d => d.ledetraad).filter(Boolean)));
      const mine = await S[j].evaluate(() => (__hk.P.dele || []).map(d => d.dn));
      if (andres.includes(clue[i]) && !(A.includes(j) && mine.includes(delAf[i]))) { const sammeOrd = A.includes(j) && clue[j] === clue[i]; if (!sammeOrd) kunEgen = false; }
    }
    ok(kunEgen, "ledetråden vises kun på den elevs skærm, der løste delen (" + A.map(i => clue[i]).join(", ") + ")");
    ok(await S[B[0]].evaluate(() => !document.querySelector(".ledetraad")), "hold B ser ingen ledetråde");
    // ---------- v3: sedlen kan kun åbnes af den rette elev ----------
    { const ejer = A[0], gaest = A[1], dn = delAf[ejer];
      await S[gaest].evaluate(dn => __hk.gaaTil("seddel", dn), dn); await sleep(250);
      const t = await S[gaest].$eval("#pFelt", e => e.innerText), harDel = await S[gaest].$("#pFelt [data-kind=del]");
      ok(t.includes("Seddel " + (dn + 1)) && (t.includes("Kun") || t.includes("løst")) && !harDel, "en anden elev ved sedlen kan ikke åbne den (»Kun … kan åbne den«)");
      const andreDn = await S[gaest].evaluate(() => (__hk.P.dele || []).map(d => d.dn));
      ok(!andreDn.includes(dn), "elevens tilstand indeholder kun egne sedler"); }
    // ---------- v3: døren kræver hele holdet ----------
    await samlDoer([A[0], A[1], A[2]], hA, false);
    await vent(v, hi => __hk.vedDoer(hi).ved === 3, hA);
    await S[A[1]].evaluate(() => __hk.kode("forkert kode"));
    await vent(S[A[1]], () => __hk.P.mission.laas.res && __hk.P.mission.laas.res.doer);
    ok(await v.evaluate(h => __hk.H.hold[h].r[1].forsog === 0, hA), "døren: kode, mens ikke hele holdet står ved døren, afvises (tæller ikke som forsøg)");
    await sleep(300);
    /* v3.1 (B5): en elev uden livstegn i 60 sek. (glemt fane, AFK) kræves ikke ved døren – men mindst 2 skal stå der */
    { const fravaer = A.find(i => ![A[0], A[1], A[2]].includes(i));
      ok(await v.evaluate(([hi, pid]) => { const sp = __hk.H.sp[pid], gl = sp.aktiv; sp.aktiv = Date.now() - 61000; const a = __hk.vedDoer(hi).alle; sp.aktiv = gl; return a && !__hk.vedDoer(hi).alle; }, [hA, IDS[fravaer]]), "døren: en elev uden livstegn i 60 sek. kræves ikke (B5) – en aktiv elev gør"); }
    ok(await S[A[1]].evaluate(() => !document.getElementById("kodeIn") && document.getElementById("pFelt").innerText.includes("Hele holdet skal stå ved døren")), "døren: kodefeltet er lukket, og eleven ser, hvem der mangler");
    await samlDoer(A, hA);
    await vent(S[A[1]], () => !!document.getElementById("kodeIn"));
    ok(true, "døren: kodefeltet åbner, når hele holdet står ved døren");
    // låsen: én forkert kode, så den rigtige (fra en anden elev på holdet) → 60 − 10 = 50
    await sleep(2100);
    await S[A[1]].evaluate(() => __hk.kode("forkert kode"));
    await vent(v, h => __hk.H.hold[h].r[1].forkert === 1, hA);
    await sleep(2100);
    const kodeA1 = await v.evaluate(m => __hk.laasKode(m), await mid(hA, 1));
    await S[A[2]].evaluate(k => __hk.kode(k.toUpperCase()), kodeA1);
    await vent(v, h => __hk.H.hold[h].r[1].aaben, hA);
    ok(await v.evaluate(h => __hk.H.hold[h].r[1].laas, hA) === 50, "låsen: alle kan skrive koden; 1 forkert kode → 50 point");
    await vent(S[A[3]], () => __hk.P.mission && __hk.laas().aaben);
    await vent(S[A[3]], () => document.getElementById("pOversigt").innerText.includes("Låsen er åben"));
    ok(true, "hele holdet ser, at låsen er åben");
    // egne opgaver: elev 1 rigtigt (+10), elev 2 forkert (0)
    await S[A[0]].evaluate(() => __hk.gaaTil("kiste", 2)); await vent(S[A[0]], () => !!document.querySelector('#pFelt [data-kind="opg"]'));
    ok(true, "ved en tekstkiste åbner elevens egen opgave");
    await opgRigtig(A[0]);
    ok((await resP(A[0], "opg")).ok && (await resP(A[0], "opg")).point === 10, "egen opgave rigtigt i første forsøg = 10 point (niveau 1)");
    await S[A[1]].evaluate(() => __hk.tomt("opg")); await vent(S[A[1]], () => __hk.P.opg.res);
    ok(!(await resP(A[1], "opg")).ok && (await resP(A[1], "opg")).point === 0, "egen opgave forkert = 0 point");
    // ret og prøv igen → rigtigt, men 0 point
    { const f = await facitOpg(A[1]); await S[A[1]].evaluate(f => __hk.svar("opg", f.ans, null), f); await vent(S[A[1]], () => __hk.P.opg.forsog === 2); ok((await resP(A[1], "opg")).ok && (await resP(A[1], "opg")).point === 0, "rettet i 2. forsøg: rigtigt, men 0 point"); }
    // næste opgave
    const nr0 = await S[A[0]].evaluate(() => __hk.P.opg.nr); await vent(S[A[0]], () => !!document.querySelector("#pFelt [data-naeste]")); await S[A[0]].click("#pFelt [data-naeste]"); await vent(S[A[0]], n => __hk.P.opg.nr === n + 1, nr0);
    ok(true, "»Næste opgave« giver en ny opgave");
    // hold B = doven: tom aflevering af delen, tom egen opgave, gættet kode; kun B[3] arbejder
    await S[B[0]].evaluate(() => __hk.tomt("del")); await vent(S[B[0]], () => (__hk.P.dele || []).some(d => d.res));
    await S[B[1]].evaluate(() => __hk.tomt("opg")); await vent(S[B[1]], () => __hk.P.opg.res);
    await S[B[2]].evaluate(() => __hk.kode("abc"));
    await vent(S[B[2]], () => __hk.P.mission.laas.res && __hk.P.mission.laas.res.lukketForDele);
    ok(await v.evaluate(h => __hk.H.hold[h].r[1].forkert === 0 && __hk.H.hold[h].r[1].forsog === 0, hB), "låsen: kode før 3 af 4 dele er løst afvises (tæller ikke som forsøg)");
    await samlDoer(B, hB); await sleep(300);
    ok(await S[B[2]].evaluate(() => !document.getElementById("kodeIn") && document.getElementById("pFelt").innerText.includes("Løs mindst 3")), "kodefeltet er lukket, indtil holdet har løst 3 dele (også når hele holdet står ved døren)");
    await opgRigtig(B[3]);
    // B[0] retter delen bagefter → løst (ledetråd), men 0 point
    { const dn = (await dele(B[0]))[0]; await loesDel(B[0], hB, 1, dn, false); ok((await resP(B[0], "del", dn)).point === 0, "doven elev: tom aflevering giver 0 point – rettet bagefter giver ledetråd, men ingen point"); }
    await sleep(2600);   /* point udsendes højst hvert 2. sek. */
    ok(await point(hA) === 80 + 50 + 10, "hold A runde 1: 4 dele × 20 + lås 50 + egen 10 = 140 (fik " + await point(hA) + ")");
    ok(await point(hB) === 10, "hold B runde 1 (doven): kun 10 point for én rigtig egen opgave (fik " + await point(hB) + ")");
    await vent(S[A[3]], p => +document.getElementById("hPoint").textContent === p, await total(hA));
    ok(true, "elevernes skærm viser holdets point");
    ok(await S[B[1]].evaluate(() => !/\b(Lynræv|Stormugle)\b.*point/.test(document.body.innerText)), "ingen individuel rangliste");
    // runden afsluttes → resultattavle (45 sek. i live, TS i test)
    await v.click("#bNu");
    await vent(v, () => __hk.H.fase === "tavle");
    for (const i of [0, 4]) await vent(S[i], () => !document.getElementById("sTavle").hidden && document.querySelectorAll("#tavle .r").length === 2);
    ok(await S[0].evaluate(() => document.querySelector("#tavle .r").classList.contains("mig")), "resultattavlen: holdet på 1. plads er markeret hos eleven");
    ok(await v.evaluate(() => !document.getElementById("tavleBox").hidden && document.querySelectorAll("#tavle .r").length === 2), "lærerskærmen viser resultattavlen");
    const svar1 = await S[0].evaluate(() => JSON.parse(localStorage.getItem("__mock_answers") || "[]"));
    ok(svar1.length === 2 && svar1.every(a => a.p_token === "tok-Lynræv") && svar1.some(a => /-D\d$/.test(a.p_qid)), "kun den loggede elev logger svar med record_answer (første forsøg på del + egen opgave): " + svar1.length);

    // ---------- runde 2: frakobling + gen-deltagelse ----------
    await vent(v, () => __hk.H.fase === "runde" && __hk.H.runde === 2, null, (TS + 8) * 1000);
    for (const i of A) await vent(S[i], () => __hk.P && __hk.P.runde === 2 && __hk.P.fase === "runde");
    ok(true, "runde 2 starter automatisk efter resultattavlen (fælles ur)");
    const fra = A[3], delFra = (await dele(fra))[0];
    // kladde: eleven har sat ét tegn, men ikke afleveret – det følger delen videre
    const fDel = await facitDel(hA, 2, delFra), gi = fDel.ans.findIndex(x => !!x);
    const kladdeAns = fDel.ans.map((x, i) => i === gi ? x : (fDel.type === "klik" ? "" : false));
    await S[fra].evaluate(([dn, a]) => { const t = Object.values(__hk.T.dele).find(x => x.info && x.info.dn === dn); t.ans = a.slice(); __hk.ping(); }, [delFra, kladdeAns]);
    await vent(v, ([h, dn]) => !!__hk.H.hold[h].r[2].d[dn].kladde, [hA, delFra]);
    ok(true, "elevens ikke-afleverede tegn (kladde) når frem til værten med pingen");
    await S[fra].evaluate(() => { __hk.offline(true); window.__mock.offline = true; });
    await vent(v, pid => !__hk.H.sp[pid].on, IDS[fra], (FK + 6) * 1000);
    ok(true, "en elev uden ping markeres som frakoblet");
    ok(await v.evaluate(pid => !!document.querySelector(`.chip.off[data-p="${pid}"]`), IDS[fra]), "lærerskærmen viser eleven som frakoblet");
    const overtager = await v.evaluate(([h, dn, pid]) => __hk.H.hold[h].r[2].d[dn].ejere.find(x => x !== pid), [hA, delFra, IDS[fra]]);
    ok(!!overtager, "en makker på holdet overtager den frakoblede elevs del");
    const ov = IDS.indexOf(overtager);
    await vent(S[ov], dn => (__hk.P.dele || []).some(d => d.dn === dn), delFra);
    ok((await dele(ov)).length === 2, "makkeren har nu to dele på sin skærm");
    ok(await S[ov].evaluate(([dn, a]) => { const t = Object.values(__hk.T.dele).find(x => x.info && x.info.dn === dn); return t && JSON.stringify(t.ans) === JSON.stringify(a); }, [delFra, kladdeAns]), "delen går videre med det, eleven nåede (kladden er sat ind hos makkeren)");
    // eleven kommer tilbage og genindlæser siden → samme id, står ikke to gange
    await S[fra].evaluate(() => { window.__mock.offline = false; __hk.offline(false); });
    await S[fra].reload();
    await vent(S[fra], () => __hk.P && __hk.P.fase === "runde" && __hk.P.runde === 2, null, 20000);
    ok(await S[fra].evaluate(() => __hk.D.id) === IDS[fra], "genindlæst elev får samme id");
    await vent(v, pid => __hk.H.sp[pid].on, IDS[fra]);
    ok(await v.evaluate(() => Object.keys(__hk.H.sp).length) === 8, "ingen dublet efter gen-deltagelse (8 elever)");
    ok((await dele(fra)).includes(delFra), "den genindlæste elev har stadig sin del");
    // hold A løser alle dele (den overtagne af makkeren) + låsen i første forsøg
    for (const i of A) for (const dn of await dele(i)) { const l = await S[i].evaluate(dn => (__hk.P.dele.find(d => d.dn === dn) || {}).loest, dn); if (!l) await loesDel(i, hA, 2, dn, false); }
    await samlDoer(A, hA);
    await S[A[0]].evaluate(k => __hk.kode(k), await v.evaluate(m => __hk.laasKode(m), await mid(hA, 2)));
    await vent(v, h => __hk.H.hold[h].r[2].aaben, hA);
    // hold B: 3 af 4 dele + låsen – 3 × 20 + 60
    for (const i of B.slice(0, 3)) await loesDel(i, hB, 2, (await dele(i))[0], false);
    await samlDoer(B, hB);
    await S[B[1]].evaluate(k => __hk.kode("  " + k + " "), await v.evaluate(m => __hk.laasKode(m), await mid(hB, 2)));
    await vent(v, h => __hk.H.hold[h].r[2].aaben, hB);
    await opgRigtig(B[2]);
    ok(await point(hA) === 80 + 60 && await point(hB) === 60 + 60 + 15, "runde 2: A = 4 dele + lås 60 = 140, B = 3 dele + lås 60 + egen 15 (niveau 2) = 135 (fik " + await point(hA) + "/" + await point(hB) + ")");
    // A[3] er væk ved rundestart (frakoblet) → får ingen del i runde 3, og holdet tæller som 3
    await S[A[3]].evaluate(() => { __hk.offline(true); window.__mock.offline = true; });
    await vent(v, pid => !__hk.H.sp[pid].on, IDS[A[3]], (FK + 8) * 1000);
    await v.click("#bNu"); await vent(v, () => __hk.H.fase === "tavle");

    // ---------- runde 3: kører til uret løber ud ----------
    await vent(v, () => __hk.H.fase === "runde" && __hk.H.runde === 3, null, (TS + 8) * 1000);
    for (const i of B) await vent(S[i], () => __hk.P && __hk.P.runde === 3 && __hk.P.fase === "runde");
    ok(await v.evaluate(([h, pid]) => { const x = __hk.H.hold[h].r[3]; return x.n === 3 && x.d.every(d => d.ejere.length && !d.ejere.includes(pid)); }, [hA, IDS[A[3]]]), "dele fordeles kun på elever, der er online ved rundestart (holdet tæller som 3)");
    await S[A[3]].evaluate(() => { window.__mock.offline = false; __hk.offline(false); __hk.ping(); });
    // B[3] trykker »Forlad kampen« → fjernes fra holdet, og delen går videre
    const dnB3 = (await dele(B[3]))[0];
    await S[B[3]].evaluate(() => __hk.forlad());
    await vent(v, pid => !__hk.H.sp[pid], IDS[B[3]]);
    ok(await v.evaluate(([h, pid, dn]) => !__hk.H.hold[h].med.includes(pid) && __hk.H.hold[h].r[3].d[dn].ejere.some(x => x !== pid && __hk.H.hold[h].med.includes(x)), [hB, IDS[B[3]], dnB3]), "»Forlad kampen« fjerner eleven fra holdet, og en makker overtager delen");
    for (const i of B.slice(0, 3)) await loesDel(i, hB, 3, (await dele(i))[0], false);
    await samlDoer(B.slice(0, 3), hB);
    await S[B[0]].evaluate(k => __hk.kode(k), await v.evaluate(m => __hk.laasKode(m), await mid(hB, 3)));
    await vent(v, h => __hk.H.hold[h].r[3].aaben, hB);
    await opgRigtig(A[0]);
    for (const i of A.slice(0, 3)) await loesDel(i, hA, 3, (await S[i].evaluate(() => __hk.P.dele.filter(d => !d.loest).map(d => d.dn)))[0], false);
    ok(await point(hA) === 60 + Math.round(20 * 4 / 3) && await point(hB) === 120, "runde 3: A = 3 dele + egen 20 omregnet fra 3 til 4 personer (27) = 87; B = 3 dele + lås = 120 (fik " + await point(hA) + "/" + await point(hB) + ")");
    // ---------- v3: Sætningssmedjen (runde 3) – hold B bygger sammen én lang sætning ----------
    let smedP = 0;
    {
      const GU = require(path.join(HER, "holdkamp_gulv.js")), SA = require(path.join(HER, "saetning.js"));
      const emne = await v.evaluate(h => __hk.smedjeEmne(h), hB), ei = GU.SMEDJE.findIndex(e => e.emne === emne.emne);
      const god = SMED_GOD[ei], daarlig = SMED_DAARLIG[ei], forvent = GU.SMEDJE_PT * SA.analyser(god).saetninger[0].point;
      await S[B[0]].evaluate(() => __hk.gaaTil("smedje", 0));
      await vent(S[B[0]], e => document.getElementById("pFelt").innerText.includes(e) && document.querySelectorAll("#pFelt .ordkort").length === 6, emne.emne);
      ok(true, "ved smedjen: holdets emne og 6 ordkort (" + emne.emne + ")");
      await S[B[0]].evaluate(t => __hk.smed(t), god);
      await vent(S[B[0]], () => __hk.P.smedje.res && __hk.P.smedje.res.faa);
      ok(await v.evaluate(h => !(__hk.H.hold[h].r[3].sm && __hk.H.hold[h].r[3].sm.n), hB), "smedjen: én elev alene kan ikke smede (mindst 2 fra holdet skal stå der)");
      await S[B[1]].evaluate(() => __hk.gaaTil("smedje", 2));
      await vent(v, h => __hk.vedSmedje(h).ved >= 2, hB);
      await S[B[0]].evaluate(t => __hk.smed(t), daarlig);
      await vent(S[B[0]], () => __hk.P.smedje.s && __hk.P.smedje.n === 1);
      ok(await v.evaluate(h => (__hk.H.hold[h].r[3].smed || 0) === 0, hB), "smedjen: sætning uden startkomma giver 0 point");
      await vent(S[B[0]], () => !!document.querySelector("#smedFarvet .mark.fejl") && document.getElementById("pFelt").innerText.includes("Næsten"));
      ok(true, "smedjen: retteren markerer det manglende komma med rødt og skriver »Næsten! Tjek kommaet …«");
      await sleep(3100);
      // B[1] skriver i brugerfladen og trykker »Smed sætningen«
      await vent(S[B[1]], () => { const b = document.querySelector("#fSmed button[type=submit]"); return b && !b.disabled; });
      await S[B[1]].fill("#smedIn", god); await S[B[1]].click("#fSmed button[type=submit]");
      await vent(v, h => __hk.H.hold[h].r[3].sm && __hk.H.hold[h].r[3].sm.n === 2, hB);
      smedP = await v.evaluate(h => __hk.H.hold[h].r[3].smed, hB);
      ok(smedP === forvent && smedP >= 50, "smedjen: lang, korrekt sætning → konstruktionspoint til holdet: " + smedP + " (= 10 × " + forvent / 10 + ")");
      await vent(S[B[0]], () => __hk.P.smedje.n === 2 && document.querySelectorAll("#smedFarvet .del.LS, #smedFarvet .del.LS-indskudt").length >= 1 && document.querySelectorAll("#smedFarvet .del.HS").length >= 1);
      ok(await S[B[0]].evaluate(() => !document.querySelector("#smedFarvet .mark.fejl") && /★/.test(document.getElementById("pFelt").innerText)), "smedjen: hele holdet ser sætningen farvet (hovedsætning/ledsætning) med stjerner");
      await sleep(2600);
      ok(await point(hB) === 120 + smedP, "smedjen: pointene lægges til holdets runde (" + await point(hB) + ")");
      ok(await S[A[0]].evaluate(() => !__hk.P.smedje || !__hk.P.smedje.s), "smedjen: det andet hold ser ikke hold B's sætning");
      await vent(v, n => document.getElementById("smedjeFeed").innerText.includes(n), await v.evaluate(h => __hk.H.hold[h].navn, hB));
      ok(await v.evaluate(() => !document.getElementById("smedjeFeed").innerText.includes("Da bussen") && /★/.test(document.getElementById("smedjeFeed").innerText)), "projektoren viser smedjens resultat (struktur + stjerner, ikke elevens tekst)");
      await vent(S[B[0]], () => !!document.querySelector("#smedFarvet"));
    }
    // højst 5 kodeforsøg pr. hold pr. runde – og højst 2 pr. elev
    await vent(v, pid => __hk.H.sp[pid].on, IDS[A[3]]);
    await samlDoer(A, hA);
    const forsøg = [A[1], A[1], A[2], A[2], A[0]];
    for (let k = 0; k < 5; k++) { await S[forsøg[k]].evaluate(k => __hk.kode("forkert " + k), k); await vent(v, ([h, n]) => __hk.H.hold[h].r[3].forkert === n, [hA, k + 1]); await sleep(2100);
      if (k === 1) { await S[A[1]].evaluate(() => __hk.kode("tredje")); await vent(S[A[1]], () => __hk.P.mission.laas.res && __hk.P.mission.laas.res.egneBrugt); ok(await v.evaluate(h => __hk.H.hold[h].r[3].forsog === 2, hA), "én elev kan højst bruge 2 af holdets kodeforsøg (kan ikke lukke låsen alene)"); await sleep(2100); } }
    ok(await v.evaluate(h => __hk.H.hold[h].r[3].lukket, hA), "låsen lukker efter 5 forkerte forsøg");
    await vent(S[A[2]], () => __hk.laas().lukket && document.getElementById("pOversigt").innerText.includes("Låsen er lukket"));
    ok(await S[A[2]].evaluate(() => !document.getElementById("kodeIn")), "eleverne får en venlig besked, og kodefeltet er væk");
    await S[A[3]].evaluate(k => __hk.kode(k), await v.evaluate(m => __hk.laasKode(m), await mid(hA, 3))); await sleep(1500);
    ok(await v.evaluate(h => !__hk.H.hold[h].r[3].aaben && __hk.H.hold[h].r[3].forkert === 5, hA) && await point(hA) === 87, "et 6. forsøg (selv det rigtige) tæller ikke");
    // et svar efter uret er løbet ud tæller ikke
    const slutAt = await v.evaluate(() => __hk.H.slutAt);
    await vent(v, () => __hk.H.fase === "slut", null, (RS + 10) * 1000);
    ok(Date.now() >= slutAt, "runde 3 slutter, når det fælles ur løber ud");
    await vent(v, () => __hk.H.gemt, null, 8000);
    const hs = await v.evaluate(() => JSON.parse(localStorage.getItem("__mock_hs")));
    const forventA = 140 + 140 + 87, forventB = 10 + 135 + 120 + smedP;
    const hA_navn = await v.evaluate(h => __hk.H.hold[h].navn, hA), hB_navn = await v.evaluate(h => __hk.H.hold[h].navn, hB);
    ok(hs.length === 2 && hs.find(x => x.navn === hA_navn).point === forventA && hs.find(x => x.navn === hB_navn).point === forventB, "highscore gemt via rv_gem_highscore: " + hA_navn + " " + forventA + ", " + hB_navn + " " + forventB);
    ok(hs.find(x => x.navn === hA_navn).laase === 2 && hs.find(x => x.navn === hB_navn).laase === 2 && hs.every(x => x.klassetrin === 8), "highscore: låse og klassetrin gemmes");
    const call = await v.evaluate(() => window.__mock.calls.find(c => c[0] === "rv_gem_highscore")[1]);
    ok(Object.keys(call).sort().join() === "p_hold,p_kamp,p_klassetrin" && call.p_hold.every(x => Object.keys(x).sort().join() === "laase,navn,point"), "rv_gem_highscore kaldes med præcis p_kamp, p_klassetrin, p_hold[{navn, point, laase}]");
    await vent(v, () => document.getElementById("hsSlut").innerText.includes("Denne uge"));
    ok(await v.evaluate(n => document.getElementById("hsSlut").innerText.includes(n), hA_navn), "lærerskærmen viser highscoren efter kampen");
    for (const i of [A[0], B[0]]) await vent(S[i], () => !document.getElementById("sTavle").hidden && document.getElementById("tavleTitel").textContent.includes("slut"));
    await vent(S[B[0]], n => document.getElementById("hsSlut").innerText.includes(n), hA_navn);
    ok(true, "eleverne ser slutstillingen og highscoren");
    const ny = await side(ctx, BASE.replace("test/holdkamp/", "test/holdkamp/") + "index.html", "forside");
    await vent(ny, n => document.getElementById("hsStart").innerText.includes(n), hB_navn);
    ok(await ny.evaluate(() => !document.getElementById("hsStart").innerText.match(/Lynræv|Stormugle|8\.A/)), "highscoren på forsiden viser holdnavne, klassetrin, point og dato – ingen elev- eller klassenavne");
    ok(await v.evaluate(() => { const r = __hk.rangering([{navn: "B", med: [1], r: {1: {egne: 0, dele: 20, laas: 0, n: 4, aaben: false}}}, {navn: "A", med: [1], r: {1: {egne: 0, dele: 0, laas: 20, n: 4, aaben: true, t: 9000}}}, {navn: "C", med: [1], r: {1: {egne: 0, dele: 0, laas: 20, n: 4, aaben: true, t: 5000}}}]); return r.map(h => h.navn).join(""); }) === "CAB", "tiebreak: lige point → flest låse → hurtigst åbnet lås");
    ok(await v.evaluate(() => __hk.rundePoint({r: {1: {egne: 30, dele: 0, laas: 0, n: 3}}}, 1) === 40 && __hk.rundePoint({r: {1: {egne: 50, dele: 0, laas: 0, n: 5}}}, 1) === 40), "egne opgaver omregnes til 4 personer (hold med 3 eller 5)");
    // login fra Tekstværkstedets spil (samme nøgle) → holdkampen kender eleven; udløbet token ignoreres
    await ny.evaluate(() => localStorage.setItem("rv-token", JSON.stringify({token: "tok-Asta", alias: "Asta", klassetrin: 8, udloeber: Date.now() + 3600e3})));
    await ny.reload(); await ny.waitForSelector("#loggetInd:not([hidden])");
    ok(await ny.$eval("#liNavn", e => e.textContent) === "Asta" && await ny.$eval("#jnL", e => e.hidden), "token fra Tekstværkstedet (localStorage rv-token) bruges – eleven logger kun ind én gang");
    await ny.evaluate(() => localStorage.setItem("rv-token", JSON.stringify({token: "tok-Asta", alias: "Asta", klassetrin: 8, udloeber: Date.now() - 1})));
    await ny.reload(); await ny.waitForSelector("#fJoin");
    ok(await ny.$eval("#loggetInd", e => e.hidden) && await ny.evaluate(() => !localStorage.getItem("rv-token")), "udløbet token ignoreres og slettes");
    // ---------- v3: trafik ----------
    { const maksVindue = (l, ms) => { l = l.slice().sort((a, b) => a - b); let b = 0, j = 0; for (let i = 0; i < l.length; i++) { while (l[i] - l[j] >= ms) j++; b = Math.max(b, i - j + 1); } return b; };
      let maksElev = 0, alle = 0; for (const p of S) { if (p.isClosed()) continue; const l = await p.evaluate(() => __hk.posLog.slice()); alle += l.length; maksElev = Math.max(maksElev, maksVindue(l, 1000)); }
      ok(alle > 0 && maksElev <= 4, "trafik: højst 4 positioner pr. sek. pr. elev (målt: højst " + maksElev + " i ét sek., " + alle + " i alt)");
      const ud = await v.evaluate(() => __hk.UDLOG.slice());
      ok(maksVindue(ud, 1000) <= 4, "trafik: værten udsender den samlede tilstand højst 4 gange pr. sek. (målt: " + maksVindue(ud, 1000) + ")"); }
    // kvote: målte beskeder (afsendt + modtaget) i hele kampen
    const pages = [v, ...S];
    let n = 0; for (const p of pages) n += await p.evaluate(() => window.__mock.count);
    const sek = (Date.now() - t0) / 1000;
    console.log(`  (kvote: ${n} beskeder på ${Math.round(sek)} sek. med 8 elever ≈ ${(n / sek).toFixed(1)}/sek.)`);
    // ---------- v3.1 (B8): »Ny kamp med de samme hold« – eleverne følger med ----------
    { const v0 = await v.evaluate(() => __hk.H.v), k0 = await v.evaluate(() => __hk.H.kamp);
      await v.click("#bNy");
      await vent(v, k => __hk.H.kamp !== k && __hk.H.fase === "lobby", k0);
      ok(await v.evaluate(v0 => __hk.H.v > v0, v0), "ny kamp med samme hold: versionsnummeret fortsætter (" + v0 + " → " + await v.evaluate(() => __hk.H.v) + ")");
      for (const i of [A[0], B[0]]) await vent(S[i], k => __hk.st && __hk.st.kamp !== k && __hk.st.fase === "lobby", k0, 15000);
      ok(true, "ny kamp med samme hold: eleverne ser den nye lobby (B8)");
      await v.click("#bStart");
      await vent(S[A[0]], () => __hk.st && __hk.st.fase === "runde" && __hk.rundeAktiv(), null, 20000);
      ok(true, "ny kamp med samme hold: eleverne er med i runde 1");
    }
    // ---------- v3.1 (B7): fingeraftryk af værtens nøgle i linket ----------
    { const link = await v.evaluate(() => __hk.elevLink());
      ok(/\?kode=\d{5}#fp=[0-9a-f]{12}$/.test(link), "QR-linket bærer værtens fingeraftryk: " + link.replace(/^.*\?/, "?"));
      const fp = link.split("#fp=")[1], kode = await v.evaluate(() => __hk.H.kode);
      const god = await side(ctx, BASE + "index.html?test=1&kode=" + kode + "#fp=" + fp, "fp-god"), ond = await side(ctx, BASE + "index.html?test=1&kode=" + kode + "#fp=000000000000", "fp-ond");
      for (const [p, n] of [[god, "Fp1"], [ond, "Fp2"]]) { await p.fill("#jn", n); await p.click("#fJoin button"); }
      await vent(god, () => __hk.erMed(), null, 20000);
      ok(await god.evaluate(f => __hk.fp === f, fp), "elev med det rigtige fingeraftryk kommer med");
      await sleep(5000);
      ok(await ond.evaluate(() => !__hk.D.sk.vaertNoegle() && !__hk.erMed()), "elev med forkert fingeraftryk låser ikke værtens nøgle (en falsk vært kan ikke overtage)");
      await god.close(); await ond.close();
      /* opfølgning runde 2: koden tastet ind kræver de 3 tegn fra tavlen ("52709-K3F"); uden dem låses værtens nøgle aldrig */
      const kort = await v.$eval("#kodeFp", e => e.textContent);
      ok(/^-[A-Z2-9]{3}$/.test(kort) && kort === "-" + await v.evaluate(f => { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", n = parseInt(f.slice(0, 4), 16); return A[n >> 11 & 31] + A[n >> 6 & 31] + A[n >> 1 & 31]; }, fp), "tavlen viser koden med 3 tegn fra fingeraftrykket: " + kode + kort);
      const [tast, kun, forkert] = [await side(ctx, BASE + "index.html?test=1", "tast"), await side(ctx, BASE + "index.html?test=1", "kun-cifre"), await side(ctx, BASE + "index.html?test=1", "forkert-fp")];
      const andet = kort.slice(1, 3) + (kort[3] === "A" ? "B" : "A");
      for (const [p, k, n] of [[tast, kode + kort.toLowerCase(), "Tast1"], [kun, kode, "Tast2"], [forkert, kode + "-" + andet, "Tast3"]]) { await p.fill("#jk", k); await p.fill("#jn", n); await p.click("#fJoin button"); }
      await vent(tast, () => __hk.erMed(), null, 20000);
      ok(true, "elev, der taster koden med de 3 tegn (også med små bogstaver), kommer med");
      ok(await kun.evaluate(() => !__hk.D.sk && /3 tegn/.test(document.getElementById("jerr").textContent)), "kun 5 cifre: eleven bliver bedt om de 3 tegn og forbinder ikke");
      await sleep(6000);
      ok(await forkert.evaluate(() => !__hk.D.sk.vaertNoegle() && !__hk.erMed()), "forkerte 3 tegn: værtens nøgle låses ikke");
      for (const p of [tast, kun, forkert]) await p.close(); }
    ok(await v.evaluate(() => window.__mock.sigErr.length === 0) && await S[0].evaluate(() => window.__mock.sigErr.length === 0), "ingen ukendte RPC-parametre");
  } catch (e) { ok(false, "testen stoppede: " + (e && e.stack || e).toString().split("\n").slice(0, 3).join(" | ")); }
  ok(errors.length === 0, "ingen konsolfejl" + (errors.length ? ": " + errors.slice(0, 5).join(" || ") : ""));
  await br.close(); srv.close();
  console.log(`\n${passes} ✓, ${fails} FEJL`);
  process.exit(fails ? 1 : 0);
})();
