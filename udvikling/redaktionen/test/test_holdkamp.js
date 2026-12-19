/* Playwright-test af Holdkampen: 1 vært + 8 elever (2 hold) gennem 3 korte runder mod mock-Supabase (broadcast + RPC).
   Kør fra udvikling/redaktionen:  node test/test_holdkamp.js
   Bygger testversionen (build_holdkamp.py --test med test/eksempel_holdmissioner.json) og live-versionen. */
const {chromium} = require("playwright");
const path = require("path"), fs = require("fs"), http = require("http"), {execSync} = require("child_process");
const HER = path.join(__dirname, ".."), ROOT = path.join(HER, "..", "..");
const MOCK = fs.readFileSync(path.join(__dirname, "mock_holdkamp.js"), "utf8");
const RS = 60, TS = 5, FK = 16;   /* runde 60 sek., tavle 5 sek., frakoblet efter 16 sek. (elever pinger hvert 10.–13. sek.; live: 25 sek.) – kun i testversionen */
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
    const v = await side(ctx, BASE + "vaert.html?test=1&rs=" + RS + "&ts=" + TS + "&ks=1&fk=" + FK, "vært");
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

    // ---------- elever ----------
    const navne = ["Lynræv", "Stormugle", "Gnistlos", "Frostsæl", "Tordenørn", "Sneravn", "Isbjørn", "Ildflue"];
    const S = [];
    for (let i = 0; i < 7; i++) S.push(await side(ctx, BASE + "index.html?test=1&kode=" + KODE, navne[i]));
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
    S.push(await side(ctx, BASE + "index.html?test=1&kode=" + KODE, navne[7]));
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
    const ekstra = await side(ctx, BASE + "index.html?test=1&kode=" + KODE, "ekstra");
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
        await S[i].click("#tMission");
        const kort = `#pMission [data-kind=del]`;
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
    async function opgRigtig(i) { const f = await facitOpg(i); await S[i].evaluate(f => { const t = __hk.T.opg; return t && __hk.svar("opg", f.ans, null); }, f); await vent(S[i], () => __hk.P.opg && __hk.P.opg.res && __hk.P.opg.forsog >= 1); }

    // ---------- runde 1 ----------
    await v.click("#bStart");
    await vent(v, () => __hk.H.fase === "runde", null, 10000);
    for (const i of [...A, ...B]) await vent(S[i], () => __hk.P && __hk.P.fase === "runde" && __hk.P.opg && !document.getElementById("sSpil").hidden);
    ok(true, "runde 1 er i gang hos alle 8 elever");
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
    { let g = null; for (const i of [...B, ...A]) { if (g) break; await S[i].click("#tEgne"); await S[i].waitForTimeout(30); g = await S[i].evaluate(() => { const t = __hk.T.opg; if (!t || !t.m || t.m.type !== "klik") return null; const gem = JSON.stringify({ans: t.ans, res: t.res, phase: t.phase});
        const k = t.m.gaps.findIndex(x => x.click); t.ans[k] = ","; t.res = {ok: true, gul: [k], forsog: 1, point: 10, marks: []}; t.phase = "done"; __hk.tegn();
        const kort = document.querySelector('[data-kind="opg"]'); const out = {gul: kort ? kort.querySelectorAll(".gap.st-gul").length : 0, txt: kort ? kort.innerText : ""};
        Object.assign(t, JSON.parse(gem)); __hk.tegn(); return out; }); await S[i].click("#tMission"); }
      ok(g !== null && (g.gul === 1 && g.txt.includes("Her kan du sætte punktum eller bruge et bindeord")), "elevsiden: gul markering + besked (" + (g ? g.gul : "ingen klik-opgave") + ")"); }
    for (const i of A.slice(1)) await loesDel(i, hA, 1, delAf[i], false);
    // ledetråde kun hos den rette elev
    const clue = {};
    for (const i of A) { await vent(S[i], () => document.querySelector("#pMission .ledetraad")); clue[i] = await S[i].$eval("#pMission .ledetraad", e => e.textContent); }
    let kunEgen = true;
    for (const i of A) for (let j = 0; j < 8; j++) if (j !== i) {
      const andres = await S[j].evaluate(() => [...document.querySelectorAll(".ledetraad")].map(e => e.textContent).concat((__hk.P.dele || []).map(d => d.ledetraad).filter(Boolean)));
      const mine = await S[j].evaluate(() => (__hk.P.dele || []).map(d => d.dn));
      if (andres.includes(clue[i]) && !(A.includes(j) && mine.includes(delAf[i]))) { const sammeOrd = A.includes(j) && clue[j] === clue[i]; if (!sammeOrd) kunEgen = false; }
    }
    ok(kunEgen, "ledetråden vises kun på den elevs skærm, der løste delen (" + A.map(i => clue[i]).join(", ") + ")");
    ok(await S[B[0]].evaluate(() => !document.querySelector(".ledetraad")), "hold B ser ingen ledetråde");
    // låsen: én forkert kode, så den rigtige (fra en anden elev på holdet) → 60 − 10 = 50
    await S[A[1]].evaluate(() => __hk.kode("forkert kode"));
    await vent(v, h => __hk.H.hold[h].r[1].forkert === 1, hA);
    await sleep(2100);
    const kodeA1 = await v.evaluate(m => __hk.laasKode(m), await mid(hA, 1));
    await S[A[2]].evaluate(k => __hk.kode(k.toUpperCase()), kodeA1);
    await vent(v, h => __hk.H.hold[h].r[1].aaben, hA);
    ok(await v.evaluate(h => __hk.H.hold[h].r[1].laas, hA) === 50, "låsen: alle kan skrive koden; 1 forkert kode → 50 point");
    await vent(S[A[3]], () => __hk.P.mission && __hk.P.mission.laas.aaben);
    ok(await S[A[3]].evaluate(() => document.getElementById("pMission").innerText.includes("Låsen er åben")), "hele holdet ser, at låsen er åben");
    // egne opgaver: elev 1 rigtigt (+10), elev 2 forkert (0)
    await S[A[0]].click("#tEgne"); await opgRigtig(A[0]);
    ok((await resP(A[0], "opg")).ok && (await resP(A[0], "opg")).point === 10, "egen opgave rigtigt i første forsøg = 10 point (niveau 1)");
    await S[A[1]].evaluate(() => __hk.tomt("opg")); await vent(S[A[1]], () => __hk.P.opg.res);
    ok(!(await resP(A[1], "opg")).ok && (await resP(A[1], "opg")).point === 0, "egen opgave forkert = 0 point");
    // ret og prøv igen → rigtigt, men 0 point
    { const f = await facitOpg(A[1]); await S[A[1]].evaluate(f => __hk.svar("opg", f.ans, null), f); await vent(S[A[1]], () => __hk.P.opg.forsog === 2); ok((await resP(A[1], "opg")).ok && (await resP(A[1], "opg")).point === 0, "rettet i 2. forsøg: rigtigt, men 0 point"); }
    // næste opgave
    const nr0 = await S[A[0]].evaluate(() => __hk.P.opg.nr); await S[A[0]].click("#pEgne [data-naeste]"); await vent(S[A[0]], n => __hk.P.opg.nr === n + 1, nr0);
    ok(true, "»Næste opgave« giver en ny opgave");
    // hold B = doven: tom aflevering af delen, tom egen opgave, gættet kode; kun B[3] arbejder
    await S[B[0]].evaluate(() => __hk.tomt("del")); await vent(S[B[0]], () => (__hk.P.dele || []).some(d => d.res));
    await S[B[1]].evaluate(() => __hk.tomt("opg")); await vent(S[B[1]], () => __hk.P.opg.res);
    await S[B[2]].evaluate(() => __hk.kode("abc"));
    await vent(S[B[2]], () => __hk.P.mission.laas.res && __hk.P.mission.laas.res.lukketForDele);
    ok(await v.evaluate(h => __hk.H.hold[h].r[1].forkert === 0 && __hk.H.hold[h].r[1].forsog === 0, hB), "låsen: kode før 3 af 4 dele er løst afvises (tæller ikke som forsøg)");
    ok(await S[B[2]].evaluate(() => !document.getElementById("kodeIn") && document.getElementById("pMission").innerText.includes("Løs mindst 3")), "kodefeltet er lukket, indtil holdet har løst 3 dele");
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
    await S[A[0]].evaluate(k => __hk.kode(k), await v.evaluate(m => __hk.laasKode(m), await mid(hA, 2)));
    await vent(v, h => __hk.H.hold[h].r[2].aaben, hA);
    // hold B: 3 af 4 dele + låsen – 3 × 20 + 60
    for (const i of B.slice(0, 3)) await loesDel(i, hB, 2, (await dele(i))[0], false);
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
    await S[B[0]].evaluate(k => __hk.kode(k), await v.evaluate(m => __hk.laasKode(m), await mid(hB, 3)));
    await vent(v, h => __hk.H.hold[h].r[3].aaben, hB);
    await opgRigtig(A[0]);
    for (const i of A.slice(0, 3)) await loesDel(i, hA, 3, (await S[i].evaluate(() => __hk.P.dele.filter(d => !d.loest).map(d => d.dn)))[0], false);
    ok(await point(hA) === 60 + Math.round(20 * 4 / 3) && await point(hB) === 120, "runde 3: A = 3 dele + egen 20 omregnet fra 3 til 4 personer (27) = 87; B = 3 dele + lås = 120 (fik " + await point(hA) + "/" + await point(hB) + ")");
    // højst 5 kodeforsøg pr. hold pr. runde – og højst 2 pr. elev
    const forsøg = [A[1], A[1], A[2], A[2], A[0]];
    for (let k = 0; k < 5; k++) { await S[forsøg[k]].evaluate(k => __hk.kode("forkert " + k), k); await vent(v, ([h, n]) => __hk.H.hold[h].r[3].forkert === n, [hA, k + 1]); await sleep(2100);
      if (k === 1) { await S[A[1]].evaluate(() => __hk.kode("tredje")); await vent(S[A[1]], () => __hk.P.mission.laas.res && __hk.P.mission.laas.res.egneBrugt); ok(await v.evaluate(h => __hk.H.hold[h].r[3].forsog === 2, hA), "én elev kan højst bruge 2 af holdets kodeforsøg (kan ikke lukke låsen alene)"); await sleep(2100); } }
    ok(await v.evaluate(h => __hk.H.hold[h].r[3].lukket, hA), "låsen lukker efter 5 forkerte forsøg");
    await vent(S[A[2]], () => __hk.P.mission.laas.lukket && document.getElementById("pMission").innerText.includes("Låsen er lukket"));
    ok(await S[A[2]].evaluate(() => !document.getElementById("kodeIn")), "eleverne får en venlig besked, og kodefeltet er væk");
    await S[A[3]].evaluate(k => __hk.kode(k), await v.evaluate(m => __hk.laasKode(m), await mid(hA, 3))); await sleep(1500);
    ok(await v.evaluate(h => !__hk.H.hold[h].r[3].aaben && __hk.H.hold[h].r[3].forkert === 5, hA) && await point(hA) === 87, "et 6. forsøg (selv det rigtige) tæller ikke");
    // et svar efter uret er løbet ud tæller ikke
    const slutAt = await v.evaluate(() => __hk.H.slutAt);
    await vent(v, () => __hk.H.fase === "slut", null, (RS + 10) * 1000);
    ok(Date.now() >= slutAt, "runde 3 slutter, når det fælles ur løber ud");
    await vent(v, () => __hk.H.gemt, null, 8000);
    const hs = await v.evaluate(() => JSON.parse(localStorage.getItem("__mock_hs")));
    const forventA = 140 + 140 + 87, forventB = 10 + 135 + 120;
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
    // kvote: målte beskeder (afsendt + modtaget) i hele kampen
    const pages = [v, ...S];
    let n = 0; for (const p of pages) n += await p.evaluate(() => window.__mock.count);
    const sek = (Date.now() - t0) / 1000;
    console.log(`  (kvote: ${n} beskeder på ${Math.round(sek)} sek. med 8 elever ≈ ${(n / sek).toFixed(1)}/sek.)`);
    ok(await v.evaluate(() => window.__mock.sigErr.length === 0) && await S[0].evaluate(() => window.__mock.sigErr.length === 0), "ingen ukendte RPC-parametre");
  } catch (e) { ok(false, "testen stoppede: " + (e && e.stack || e).toString().split("\n").slice(0, 3).join(" | ")); }
  ok(errors.length === 0, "ingen konsolfejl" + (errors.length ? ": " + errors.slice(0, 5).join(" || ") : ""));
  await br.close(); srv.close();
  console.log(`\n${passes} ✓, ${fails} FEJL`);
  process.exit(fails ? 1 : 0);
})();
