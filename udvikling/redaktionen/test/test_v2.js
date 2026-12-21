/* Playwright-test af Tekstværkstedet v2 (byen Havnstrup) mod mock-Supabase.
   Kør fra udvikling/redaktionen:  node test/test_v2.js   (bygger først v2 + testversion og kører unit-testen)
   Skærmbilleder: test/skaermbilleder/ (deviceScaleFactor 1). Testkrogen (window.__rv) findes kun i testversionen. */
const {chromium} = require("playwright");
const path = require("path"), fs = require("fs"), {execSync} = require("child_process");
const HER = path.join(__dirname, ".."), ROOT = path.join(HER, "..", "..");
const PROD = path.join(ROOT, "redaktionen", "v2", "index.html"), GAME = path.join(HER, "test", "index_test.html"), TEACH = path.join(ROOT, "redaktionen", "laerer.html");
const LIVE_V1 = path.join(ROOT, "redaktionen", "index.html");
const SHOTS = path.join(__dirname, "skaermbilleder");
const MOCK = fs.readFileSync(path.join(__dirname, "mock_supabase.js"), "utf8");

let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) { passes++; console.log("  ✓ " + msg); } else { fails++; console.log("  ✗ FEJL: " + msg); } };

console.log("Byg + unit-test");
const v1Foer = fs.readFileSync(LIVE_V1, "utf8");
execSync("python3 build.py && python3 build.py --test", {cwd: HER, stdio: "inherit"});
ok(fs.readFileSync(LIVE_V1, "utf8") === v1Foer, "build.py rører ikke live-siden redaktionen/index.html (v1)");
try { execSync("node test/test_motor.js", {cwd: HER, stdio: "inherit"}); ok(true, "unit-test af motor, tre v2-regler og byens kort"); } catch (e) { ok(false, "unit-test af motor, tre v2-regler og byens kort"); }
/* chkjs.sh skriver altid /tmp/_chk.js – parallelle agenter overskrev hinandens fil. Her bruges en egen sti. */
const CHK = "sed 's#/tmp/_chk.js#/tmp/_chk_v2_" + process.pid + ".js#g' " + path.join(ROOT, "udvikling/stavejagten/chkjs.sh") + " | sh -s ";
for (const f of [PROD, GAME, TEACH]) { try { execSync(CHK + f); ok(true, "chkjs " + path.relative(ROOT, f)); } catch (e) { ok(false, "chkjs " + f); } }
{ const src = fs.readFileSync(PROD, "utf8");
  ok(!src.includes('"facit"') && !src.includes("Lørdag skulle vi spille mod Strandby"), "facit og de store tekster står ikke i sidens kildetekst");
  ok(!src.includes("__rv") && !src.includes("test=1") && !src.includes("/*TEST*/"), "elevversionen har ingen testkrog (window.__rv, ?test=1)"); }

const errors = [];
async function newPage(browser, url, opt) {
  opt = opt || {};
  const ctx = await browser.newContext(Object.assign({viewport: {width: 1280, height: 800}, deviceScaleFactor: 1}, opt.ctx || {}));
  if (opt.seed) await ctx.addInitScript(sd => { window.__mockSeed = sd; }, opt.seed);
  const page = await ctx.newPage();
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, r => r.fulfill({status: 200, contentType: "application/javascript", body: MOCK}));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({status: 200, contentType: "text/css", body: ""}));
  page.on("console", m => { if (m.type() === "error") errors.push(url + ": " + m.text()); });
  page.on("pageerror", e => errors.push(url + ": " + e.message));
  await page.goto("file://" + url);
  return page;
}
const st = page => page.evaluate(() => {
  const $ = id => document.getElementById(id), r = window.__rv;
  const ov = !$("ov").hidden;
  return {ov, md: ov ? $("md").innerText : "", sec: ["sPlay", "sWrite", "sSmed", "sLogin", "sWorld", "sShop"].find(id => !$(id).hidden), phase: r && r.T && r.T.phase, type: r && r.T && r.T.o.type, bane: r && r.T && r.T.o.bane, st: !!(r && r.T && r.T.s.st), spor: !!(r && r.T && r.T.s.isSpor)};
});
const pos = page => page.evaluate(() => window.__rv.pos());
const clickText = (page, sel, txt) => page.evaluate(([s, t]) => { const b = [...document.querySelectorAll(s)].find(x => x.textContent === t && !x.disabled); if (b) b.click(); return !!b; }, [sel, txt]);
async function okModal(page) { await page.click("#md [data-ok]"); await page.waitForTimeout(30); }

/* gå hen til en ting: teleport tæt på (testkrog) og KLIK på tingen på kortet (spilleren går selv derhen og undersøger), eller tryk E */
async function undersoeg(page, id, how) {
  if (!(await page.evaluate(id => window.__rv.teleport(id), id))) ok(false, "teleport til " + id);
  await page.waitForTimeout(60);
  if (how === "E") {
    await page.waitForFunction(id => window.__rv.naer() === id || (window.__rv.naer() || "").startsWith(id), id, {timeout: 3000}).catch(() => {});
    if (await page.evaluate(id => window.__rv.naer() === id || (window.__rv.naer() || "").startsWith(id), id)) { await page.keyboard.press("e"); return; }
  }
  const o = await page.evaluate(id => window.__rv.objs().find(o => o.id === id), id);
  const s = await page.evaluate(([x, y]) => window.__rv.skaerm(x, y), [o.x, o.y]);
  const box = await page.$eval("#cv", e => { const r = e.getBoundingClientRect(); return {x: r.left, y: r.top}; });
  await page.mouse.click(box.x + s.x, box.y + s.y);
  await page.waitForFunction(() => !document.getElementById("ov").hidden || document.getElementById("sPlay").hidden === false, null, {timeout: 4000}).catch(() => {});
}

/* løs det, der står på skærmen, til eleven er tilbage i byen. hooks: {runde(page, s), skriv(page)} */
const TXT_K1 = "Træningen er flyttet til mandag klokken fem, og vi mødes ved klubhuset. Husk jeres støvler og en flaske vand. Vi spiller kamp bagefter, men det slutter inden mørket.";
const TXT_KV = [null,
  "Vi beklager over for læserne, at forsiden kom uden komma i nat. Da trykkeriet stod stille, forsvandt alle tegn. Her er vores rettelse til læserne.",
  "Mira gik op ad trappen i fyrtårnet med lygten, kompasset og tovet. Jonas, kom nu herop, råbte hun. Bob gøede nede i mørket.",
  null,
  "Ja, jeg vil gerne være byens nye tekstretter. Tegnene betyder noget, fordi de viser, hvor en tanke slutter.\n\nUden tegn misforstår folk hinanden. Derfor vil jeg passe godt på dem hver dag."];
const TXT_LANG = "Pas på Natugle, der skriver falske opslag om byen. Hun har snydt mange folk i Havnstrup i denne uge.\n\nMin ven Karla fra Vejle fik også en mærkelig besked. Hun troede først på den, men så ringede hun til mig. Del dette opslag med alle, du kender.";
async function loesAlt(page, hooks, stats) {
  hooks = hooks || {}; stats = stats || {};
  for (let g = 0; g < 120; g++) {
    const s = await st(page);
    if (s.ov) {
      if (await page.$("#sq")) {   /* spor-spørgsmål: et forkert svar giver hint, så det rigtige */
        const q = await page.evaluate(() => window.__rv.T.o.spoergsmaal);
        await clickText(page, "#sq .choice", q.svar.find(x => x !== q.facit)); await page.waitForTimeout(20);
        if ((await page.$eval("#sqOut", e => e.innerText)).includes("💡")) stats.sporHint = (stats.sporHint || 0) + 1;
        await clickText(page, "#sq .choice", q.facit); await page.click("#sqGo"); stats.spor = (stats.spor || 0) + 1; continue;
      }
      if (await page.$("#lqF")) {
        if (hooks.laas) { await hooks.laas(page); continue; }
        return "laas";
      }
      if (await page.$("#rvc")) { const f = await page.evaluate(() => { const r = window.__rv; const id = r.T.rvList.find(x => !r.T.rv[x.id]).id; return r.T.rvList.find(x => x.id === id).facit; }); await clickText(page, "#rvc .choice", f); await page.click("#rvGo"); continue; }
      if (await page.$("#md [data-ok]")) { await okModal(page); continue; }
      return "modal?";
    }
    if (s.sec === "sPlay" && s.phase === "work") {
      stats.tekster = (stats.tekster || 0) + 1;
      if (s.st && hooks.runde && await hooks.runde(page, s)) continue;
      if (s.type === "vaelg") await page.evaluate(() => document.querySelectorAll("#vc .choice")[window.__rv.vaelgFacit()].click());
      else {
        /* replikvalg i teksten (💬) først */
        for (let k = 0; k < 4 && await page.$("#area button.rv:not(.ok)"); k++) { await page.click("#area button.rv:not(.ok)"); await page.waitForTimeout(30); const f = await page.evaluate(() => { const r = window.__rv; const x = r.T.rvList.find(x => !r.T.rv[x.id]); return x && x.facit; }); await clickText(page, "#rvc .choice", f); await page.click("#rvGo"); }
        await page.evaluate(() => { window.__rv.set(window.__rv.facit(1)); }); await page.click("#bAfl");
      }
      await page.waitForTimeout(20); continue;
    }
    if (s.sec === "sPlay" && s.phase === "done") { await page.click("#bNext"); await page.waitForTimeout(30); continue; }
    if (s.sec === "sWrite") { if (hooks.skriv) await hooks.skriv(page); else { const kv = await page.evaluate(() => window.__rv.KV.findIndex(K => document.getElementById("wTask").textContent.startsWith(K.dintur.ramme))); await skriv(page, kv === 0 ? TXT_K1 : TXT_KV[kv] || TXT_LANG); } continue; }
    if (s.sec === "sSmed") { if (hooks.smed) await hooks.smed(page); else await smed(page); continue; }
    if (s.sec === "sWorld") return "by";
    await page.waitForTimeout(40);
  }
  return "timeout";
}
/* Sætningssmeden: en korrekt sætning med kvarterets konstruktion (K1 HS+LS … K5 HS+indskud+LS) */
const SMED_TXT = ["Vi tog hjem fra træningen, fordi det begyndte at regne.", "Da trykkeriet stod stille, forsvandt alle tegnene fra avisen.", "Bogen, som lå på skrivebordet, var skrevet med rødt blæk.", "Jeg tror, at Liv kommer, når bussen holder ved stoppestedet.", "Kvinden, der sad ved kaffebordet, sagde, at hun kendte Skyggen."];
async function smed(page, txt) {
  const vi = await page.evaluate(() => window.__rv.KV.findIndex(K => document.getElementById("smKunde").textContent.endsWith(K.navn)));
  await page.fill("#smText", txt || SMED_TXT[vi]); await page.click("#smCheck"); await page.waitForTimeout(30);
  if (!(await page.$("#smVidere"))) { ok(false, "Sætningssmeden godkendte ikke: " + (await page.$eval("#sSmed", e => e.innerText)).slice(0, 300)); await page.click("#smBack"); return; }
  await page.click("#smVidere"); await page.waitForTimeout(30);
}
/* løs ÉN opgave i opgave-laget (rigtigt i første forsøg) og tryk Videre – modaler bagefter lukkes IKKE */
async function loesEn(page) {
  const s = await st(page); if (s.sec !== "sPlay" || s.phase !== "work") return false;
  if (s.type === "vaelg") await page.evaluate(() => document.querySelectorAll("#vc .choice")[window.__rv.vaelgFacit()].click());
  else { await page.evaluate(() => { window.__rv.set(window.__rv.facit(1)); }); await page.click("#bAfl"); }
  await page.waitForTimeout(30); if ((await st(page)).phase !== "done") return false;
  await page.click("#bNext"); await page.waitForTimeout(40); return true;
}
async function skriv(page, txt) {
  await page.fill("#wText", txt); await page.click("#wCheck"); await page.waitForTimeout(20);
  for (let i = 0; i < 20; i++) { const b = await page.$("#wOut button[data-ok]"); if (!b) break; await b.click(); }
  if (!(await page.$("#wSave"))) { ok(false, "Din tur: kan ikke gemme – " + await page.$eval("#wErr", e => e.textContent) + " " + (await page.$eval("#wOut", e => e.innerText)).slice(0, 200)); return; }
  await page.click("#wSave"); await page.waitForTimeout(30);
}
async function laasRigtig(page, wrong, vi) {
  const L = await page.evaluate(vi => window.__rv.KV[vi].laas, vi || 0);
  for (const g of wrong || []) { await page.fill("#lqIn", g); await page.click("#lqF button"); await page.waitForTimeout(20); }
  await page.fill("#lqIn", L.kode[0]); await page.click("#lqF button"); await page.waitForSelector("#lqGo"); await page.click("#lqGo");
}

/* spil kvarter vi helt igennem: følg målet (maal) – npc → steder → stor tekst → Din tur → lås */
async function spilKvarter(page, vi, hooks, stats) {
  for (let n = 0; n < 20; n++) {
    const m = await page.evaluate(vi => window.__rv.maal(vi), vi);
    if (!m) return true;
    const id = /^K\d/.test(m) ? m : m + ":" + vi;
    await undersoeg(page, id, n % 2 ? "E" : "klik");
    if (m === "laas") { await page.waitForSelector("#lqF"); if (hooks && hooks.laasFoer) await hooks.laasFoer(page); await laasRigtig(page, hooks && hooks.forkerteKoder, vi); await page.waitForTimeout(40); while ((await st(page)).ov) await okModal(page); continue; }
    const r = await loesAlt(page, hooks, stats);
    if (r !== "by") { ok(false, "kvarter " + (vi + 1) + ": uventet tilstand " + r + " ved " + m); return false; }
  }
  return false;
}

(async () => {
  const browser = await chromium.launch();
  fs.mkdirSync(SHOTS, {recursive: true});

  console.log("Gæst 8. klasse: spil kvarter 1 (Sportsklubben) helt igennem – med regel 1 i den store tekst");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8");
    ok((await st(page)).md.includes("Velkommen til Havnstrup"), "intro: velkommen til Havnstrup");
    await okModal(page);
    ok((await st(page)).md.includes("Træner Hansen"), "ankomst: Træner Hansen giver den første gåde");
    await okModal(page);
    ok((await page.$eval("#gTxt", e => e.textContent)).includes("boldene sover"), "gåden står under kortet");
    const obj = await page.evaluate(() => window.__rv.objs());
    ok(obj.filter(o => o.vi === 0 && o.type === "sted").every(o => o.marker === "?"), "? over alle steder i kvarter 1");
    ok(obj.filter(o => o.vi > 0).every(o => o.skjult), "kvarter 2–5 er skjult (???) fra start");
    ok(obj.filter(o => o.vi === 0 && o.type === "lokke").length >= 1, "der er et lokkested (gåden skal læses – ingen pil)");
    await page.waitForTimeout(2400);
    await page.screenshot({path: path.join(SHOTS, "1_byen.png")});
    const stats = {};
    let r1Valg = null, r1Set = false;
    const hooks = {
      runde: async (page, s) => {
        const R = await page.evaluate(() => ({r: window.__rv.R.runde.r, b: window.__rv.R.b, tekst: window.__rv.T.o.tekst, id: window.__rv.T.o.id}));
        if (R.r === 0) {
          ok(R.id === "ST-K1-R1" && R.b === "R1", "stor tekst runde 1 = R1 (qid ST-K1-R1)");
          if (!r1Set) { r1Set = true; await page.waitForTimeout(2300); await page.screenshot({path: path.join(SHOTS, "3_stor_tekst.png")});
            const lay = await page.evaluate(() => { const t = document.getElementById("task"), gs = [...document.querySelectorAll("#txt .gap.c")].filter(g => g !== document.activeElement), txt = document.getElementById("txt"); const lh = parseFloat(getComputedStyle(txt).lineHeight) / parseFloat(getComputedStyle(txt).fontSize);
              return {h: t.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(t).lineHeight), n: gs.length, maxW: Math.max(...gs.map(g => g.getBoundingClientRect().width)), border: getComputedStyle(gs[0]).borderTopColor, lhRel: lh}; });
            ok(lay.h <= lay.lh * 1.5, "stor tekst: instruktionen er én linje (" + Math.round(lay.h) + " px)");
            ok(lay.maxW <= 14 && /rgba\(0, 0, 0, 0\)|transparent/.test(lay.border), "stor tekst: " + lay.n + " tomme mellemrum er smalle og uden boks (maks. " + lay.maxW.toFixed(0) + " px)");
            ok(lay.lhRel <= 1.9, "stor tekst: linjeafstand som almindelig læsning (" + lay.lhRel.toFixed(2) + ")");
            await page.click("#bWhy"); const kort = (await st(page)).md; await okModal(page);
            ok(kort.includes("Runde 1 af 2") && kort.includes("både punktum og intet"), "❓ Reglen: rundens forklaring og regel 1 står dér"); }
          /* regel 1 i brugerfladen: punktum ved det første valgfrie sted, intet ved resten */
          const info = await page.evaluate(() => { const r = window.__rv, f = r.facit(0), opt = r.T.m.gaps.map((g, i) => g.opt ? i : -1).filter(i => i >= 0); f[opt[0]] = "."; r.set(f); return {opt, ord: r.T.m.words[opt[0] + 1].base}; });
          ok(info.opt.length >= 3, "R1-runde: " + info.opt.length + " steder hvor både intet og punktum er rigtigt");
          ok(/^\p{Lu}/u.test(await page.$eval('#txt .w:nth-child(' + (info.opt[0] + 2) + ')', e => e.textContent.trim())), "elevens punktum giver stort bogstav i næste ord (" + info.ord + ")");
          ok(await page.$eval('#txt .gap[data-g="' + info.opt[0] + '"]', g => g.getBoundingClientRect().width >= 18 && getComputedStyle(g).borderTopStyle === "solid"), "et sat tegn står i en tydelig boks");
          await page.click("#bAfl"); await page.waitForTimeout(30);
          ok((await st(page)).phase === "done", "punktum ved ét valgfrit sted og intet ved de andre godkendes i første forsøg");
          r1Valg = info; return true;
        }
        if (R.r === 1) {
          const w = R.tekst.split(" ");
          const v = await page.evaluate(() => window.__rv.SV.by.k.K1.valg);
          ok(R.id === "ST-K1-R2" && v.length === 1, "runde 2 = R2; elevens valg er gemt (" + JSON.stringify(v) + ")");
          const j = (await page.evaluate(() => window.__rv.R.runde.idx)).indexOf(v[0]);
          ok(/\.$/.test(w[j]) && /^\p{Lu}/u.test(w[j + 1]), "runde 2: punktum + stort bogstav står rettet (" + w[j] + " " + w[j + 1] + ")");
          ok(await page.evaluate(j => !window.__rv.T.m.gaps[j].click, j), "runde 2: kommaet dér er ikke længere et mellemrum i komma-runden");
          return false;
        }
        return false;
      },
      laasFoer: async page => { await page.waitForTimeout(2300); await page.screenshot({path: path.join(SHOTS, "4_laas.png")}); },
      forkerteKoder: ["biblioteket", "svømmehallen"]
    };
    /* et sted: skærmbillede af stedets kort */
    await page.evaluate(() => window.__rv.teleport("K1-1")); await page.waitForTimeout(2400);
    await page.keyboard.press("e"); await page.waitForTimeout(250);
    if ((await st(page)).md.includes("Materialerummet")) await page.screenshot({path: path.join(SHOTS, "2_sted.png")});
    await page.click("#md [data-ok]"); await page.waitForTimeout(40);
    ok((await st(page)).sec === "sPlay", "stedet åbner en opgave (genbrug af v1's opgave-UI)");
    await loesAlt(page, hooks, stats);
    const done = await spilKvarter(page, 0, hooks, stats);
    ok(done, "kvarter 1 spillet helt igennem");
    const SV = await page.evaluate(() => window.__rv.SV);
    ok(SV.story.laas[0] === true && SV.by.k.K1.stDone && SV.by.k.K1.dt && Object.keys(SV.by.k.K1.fundet).length === 6, "6 ledetråde, stor tekst, Din tur og lås klaret");
    ok(stats.spor === 4 && stats.sporHint === 4, "4 spor med læsespørgsmål; forkert svar giver hint (" + stats.spor + "/" + stats.sporHint + ")");
    ok(r1Valg, "regel 1 blev afprøvet i brugerfladen");
    ok(await page.evaluate(() => !window.__rv.fast(23, 8) && !window.__rv.fast(24, 9)), "porten til kvarter 2 er åben");
    ok(await page.evaluate(() => window.__rv.objs().filter(o => o.vi === 1).every(o => !o.skjult)), "kvarter 2 (Avisen) er synligt");
    /* notesbogen har ledetrådene */
    await page.keyboard.press("n"); await page.waitForTimeout(40);
    const nb = (await st(page)).md;
    ok(nb.includes("Detektivens notesbog") && nb.includes("rød kuglepen") && nb.includes("Koden var"), "notesbogen viser ledetråde og koden");
    await okModal(page);
    /* gå gennem porten med tastaturet */
    await page.evaluate(() => { const r = window.__rv; r.G.p.x = 21.5; r.G.p.y = 8.5; });
    await page.keyboard.down("ArrowRight"); await page.waitForTimeout(900); await page.keyboard.up("ArrowRight"); await page.waitForTimeout(60);
    ok((await pos(page)).x > 24.5 && await page.evaluate(() => window.__rv.G.kv) === 1, "gennem den åbne port til Avisen med piletasten (x=" + (await pos(page)).x.toFixed(1) + ")");
    ok(await page.evaluate(() => window.__rv.maal(1)) === "npc", "Avisen: første mål er at tale med personen med !");
    await page.close();
  }

  console.log("Alle fem kvarterer igennem (regel 2 i Studiet, regel 3 i Gyserforlaget) – til finalen");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8"); await okModal(page); await okModal(page);
    const seen = {rv: 0, r2r3: false, runder: []};
    const hooks = {runde: async page => {
      const o = await page.evaluate(() => ({id: window.__rv.T.o.id, bane: window.__rv.T.o.bane, d: window.__rv.T.o.delregel, task: document.getElementById("task").textContent, rv: window.__rv.T.rvList.length, phs: window.__rv.T.m.words ? window.__rv.T.m.words.filter((w, i) => /^\{RV\d+\}$/.test(w.base) && !window.__rv.T.m.gaps[i].click).length : 0}));
      seen.runder.push(o.id); seen.rv += o.phs;
      if (/^ST-K[35]-/.test(o.id)) { const bg = await page.$eval("#task", e => getComputedStyle(e).backgroundColor); seen.kontrast = (seen.kontrast || 0) + (/^rgba?\(255, 255, 255/.test(bg) ? 1 : 0); }
      if (o.id === "ST-K2-R3") seen.k2 = await page.evaluate(() => !document.querySelector(".sysbox") && !window.__rv.T.m.strict && /vælg intet, komma, punktum eller \?/.test(document.getElementById("task").textContent));
      if (o.id === "ST-K5-R2") { await page.click("#bWhy"); const kort = (await st(page)).md; await okModal(page);
        seen.r2r3 = o.bane === "R2" && o.d === "stor tekst R2+R3" && o.task.includes("Komma mellem helsætninger + Komma efter ledsætning") && kort.includes("Runde 2 af 4") && kort.includes("Komma efter en ledsætning"); }
      if (o.rv) { const b = await page.$("#bAfl"); seen.laastUdenRv = b && await b.isDisabled(); }
      return false; }};
    for (let vi = 0; vi < 5; vi++) {
      if (vi) { ok(await page.evaluate(vi => window.__rv.objs().filter(o => o.vi === vi).every(o => !o.skjult), vi), "kvarter " + (vi + 1) + " er åbent"); }
      ok(await spilKvarter(page, vi, hooks, {}), "kvarter " + (vi + 1) + " (" + (await page.evaluate(vi => window.__rv.KV[vi].navn, vi)) + ") spillet igennem");
    }
    ok(seen.runder.join(",") === "ST-K1-R1,ST-K1-R2,ST-K2-R3,ST-K3-R5,ST-K4-R7,ST-K4-R8,ST-K5-R1,ST-K5-R2,ST-K5-R7,ST-K5-R8", "alle runder i de store tekster: " + seen.runder.join(","));
    ok(seen.k2, "K2: én samlet runde R3+R4 UDEN systemvalg (startkomma kræves), fælles instruktion");
    ok(seen.kontrast === 5, "instruktionslinjen står på hvid baggrund i K3 og K5 (kontrast)");
    ok(seen.r2r3, "regel 2: Studiets runde 2 dækker R2+R3, logges som R2 og viser rundens forklaring (under ❓ Reglen)");
    ok(seen.rv === 2 && seen.laastUdenRv, "regel 3: {RV1}/{RV2} er replikvalg i teksten (ikke mellemrum); Aflever er låst, til de er valgt");
    ok(await page.evaluate(() => window.__rv.SV.story.slut), "finalen: Skyggen er afsløret");
    await page.close();
  }

  console.log("Doven elev: kan ikke springe over");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g7"); await okModal(page); await okModal(page);
    /* låsen og den store tekst før tiden */
    await undersoeg(page, "laas:0", "E");
    let s = await st(page);
    ok(s.ov && !(await page.$("#lqF")) && s.md.includes("kræver en kode"), "låsen kan ikke åbnes, før kvarterets sag er løst");
    await okModal(page);
    await undersoeg(page, "st:0", "E"); s = await st(page);
    ok(s.ov && s.md.includes("ulæselig") && s.sec === "sWorld", "den store tekst kan ikke rettes før ledetrådene");
    await okModal(page);
    await undersoeg(page, "dintur:0", "E"); s = await st(page);
    ok(s.ov && s.sec === "sWorld" && !(await page.$("#wText:visible")), "Din tur kan ikke startes før den store tekst");
    await okModal(page);
    /* navigationsgåde: forkert sted → ingen opgave; hint først efter 2 forkerte besøg */
    const gt0 = await page.$eval("#gTxt", e => e.textContent);
    await undersoeg(page, "K1-3", "E"); s = await st(page);
    ok(s.md.includes("passer ikke med gåden") && s.sec === "sWorld", "forkert sted (Kiosken) giver ingen opgave");
    await okModal(page);
    ok(!(await page.$eval("#gTxt", e => e.textContent)).includes("Hint"), "intet hint efter 1 forkert besøg");
    await undersoeg(page, "lokke:0:e", "E"); s = await st(page);
    ok(s.md.includes("hint"), "efter 2 forkerte besøg: notesbogen får et hint");
    await okModal(page);
    ok((await page.$eval("#gTxt", e => e.textContent)).includes("Hint") && gt0.length > 10, "hintet står ved gåden");
    await page.keyboard.press("n"); ok((await st(page)).md.includes("💡 Hint"), "hintet står i notesbogen"); await okModal(page);
    ok(await page.evaluate(() => { const r = window.__rv; return r.KV.every(K => K.steder.every((s, i) => { const p = i === 0 ? K.ankomst : K.steder.find(x => x.naeste === s.id) || K.ankomst; return !p.gaade.toLowerCase().includes(s.navn.toLowerCase()); })); }), "ingen gåde nævner stedets navn direkte (ingen pil)");
    /* rigtigt sted, men doven: tom aflevering er låst, volapyk-gæt skal rettes, ← Byen giver ingen ledetråd */
    await undersoeg(page, "K1-1", "E"); await okModal(page);
    ok(await page.$eval("#bAfl", b => b.disabled), "Aflever er låst uden arbejde");
    await page.evaluate(() => document.getElementById("bAfl").click()); await page.waitForTimeout(30);
    ok((await st(page)).phase === "work", "tvunget klik på låst Aflever gør intet");
    await page.evaluate(() => { const r = window.__rv; r.set(r.T.m.gaps.map(() => "!")); }); await page.click("#bAfl");
    ok((await st(page)).phase === "fix" && !(await page.$("#bNext")), "gæt overalt: skal rettes til, ingen Videre-knap");
    await page.click("#bQuit"); await okModal(page);
    ok((await st(page)).sec === "sWorld" && await page.evaluate(() => window.__rv.maal(0)) === "K1-1" && !(await page.evaluate(() => window.__rv.SV.by.k.K1.fundet["K1-1"])), "tilbage til byen uden løsning: ingen ledetråd, samme mål");
    /* porten: tastatur og klik kan ikke komme forbi */
    await page.evaluate(() => { const r = window.__rv; r.G.p.x = 21.5; r.G.p.y = 8.5; });
    await page.keyboard.down("ArrowRight"); await page.waitForTimeout(900); await page.keyboard.up("ArrowRight");
    ok((await pos(page)).x < 23 && await page.evaluate(() => window.__rv.G.kv) === 0, "lukket port: piletasten stopper ved porten (x=" + (await pos(page)).x.toFixed(2) + ")");
    const fl = await page.evaluate(() => { const r = window.__rv, s = r.skaerm(27, 9); return s; });
    const box = await page.$eval("#cv", e => { const r = e.getBoundingClientRect(); return {x: r.left, y: r.top}; });
    await page.mouse.click(box.x + fl.x, box.y + fl.y); await page.waitForTimeout(700);
    ok((await pos(page)).x < 23 && /ikke komme|kan ikke/.test(await page.$eval("#flash", e => e.textContent)), "klik bag porten: siger at man ikke kan komme derhen");
    ok(await page.evaluate(() => window.__rv.objs().filter(o => o.vi === 1).every(o => o.skjult)), "kvarter 2 er stadig skjult");
    await page.close();
  }
  { /* doven rute i den store tekst: feedback må ikke kunne klikkes igennem */
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8"); await okModal(page); await okModal(page);
    ok(await page.evaluate(() => window.__rv.klarTilStor(0)) === "st", "testkrog: K1 klar til den store tekst");
    await undersoeg(page, "st:0", "E"); await okModal(page); await page.waitForTimeout(60);
    ok(await page.evaluate(() => document.activeElement && document.activeElement.classList.contains("gap")), "fokus står i teksten, når opgaven åbner");
    /* reviewerens rute: "." i de første 8 mellemrum → Aflever */
    await page.evaluate(() => { const r = window.__rv, a = r.T.m.gaps.map(() => ""); for (let i = 0; i < 8; i++) a[i] = "."; r.set(a); }); await page.click("#bAfl"); await page.waitForTimeout(40);
    const fb1 = await page.evaluate(() => ({bad: [...document.querySelectorAll("#txt .gap.st-bad")].map(g => +g.dataset.g), tom: [...document.querySelectorAll("#txt .gap.st-bad")].filter(g => !g.textContent.trim()).length, ok: document.querySelectorAll("#txt .gap.st-ok").length, txt: document.getElementById("fb").innerText}));
    ok(fb1.tom === 0 && fb1.ok === 0 && fb1.bad.every(i => i < 8), "ret til: kun elevens egne forkerte tegn markeres – ingen tomme mellemrum, intet grønt (" + fb1.bad.length + " røde)");
    ok(/mangler \d+ tegn i linje \d/.test(fb1.txt) || /Mange af dine tegn/.test(fb1.txt), "manglende tegn meldes som et antal pr. linje");
    /* næsten rigtigt med ét forkert tegn: kun det markeres; to forsøg samme sted → menuen viser REGLEN, aldrig det rigtige tegn */
    const forkert = await page.evaluate(() => { const r = window.__rv, f = r.facit(0), i = r.T.m.gaps.findIndex((g, k) => g.click && !g.req && !g.opt && k > 3); f[i] = "?"; const j = r.T.m.gaps.findIndex((g, k) => g.req && !g.opt); f[j] = ""; r.set(f); return [i, j]; });
    await page.click("#bFix"); await page.waitForTimeout(40);
    const fb2 = await page.evaluate(() => ({bad: [...document.querySelectorAll("#txt .gap.st-bad")].map(g => +g.dataset.g), txt: document.getElementById("fb").innerText}));
    ok(fb2.bad.length === 1 && fb2.bad[0] === forkert[0] && /mangler 1 tegn i linje 1/.test(fb2.txt), "ét forkert tegn markeres rødt; det manglende meldes kun som 'der mangler 1 tegn i linje 1'");
    await page.click("#bFix"); await page.waitForTimeout(40);
    await page.click('#txt .gap[data-g="' + forkert[0] + '"]'); await page.waitForTimeout(40);
    const mn = await page.evaluate(() => ({p: (document.querySelector("#menu p") || {}).textContent || "", rt: document.querySelectorAll("#menu .rt").length}));
    ok(mn.rt === 0 && /Reglen:/.test(mn.p), "efter to forsøg samme sted: hint om reglen, intet markeret svar i menuen");
    await page.keyboard.press("Escape");
    /* start forfra på opgaven til tilfældige klik */
    await page.evaluate(() => { const r = window.__rv; r.T.phase = "work"; r.set(r.T.m.gaps.map(() => "")); });
    /* tilfældige klik: 150 klik må ikke løse K1's store tekst */
    let klik = 0;
    const tilf = n => Math.floor(Math.random() * n);
    while (klik < 150 && (await st(page)).phase !== "done") {
      const knap = await page.$("#bAfl:not([disabled])") || await page.$("#bFix");
      if (knap && Math.random() < .15) { await knap.click(); klik++; continue; }
      const gaps = await page.$$("#txt .gap.c"); if (!gaps.length) break;
      await gaps[tilf(gaps.length)].click(); klik++;
      const valg = await page.$$("#menu button"); if (valg.length) { await valg[tilf(valg.length)].click(); klik++; }
    }
    ok((await st(page)).phase !== "done", "150 tilfældige klik løser ikke K1's store tekst (" + klik + " klik)");
    /* v3 §1: fælles tegnmenu i R1-runden, og komma i stedet for punktum (uden bindeord) = godkendt, men gult */
    await page.evaluate(() => { const r = window.__rv; r.T.phase = "work"; r.T.gr = null; r.set(r.T.m.gaps.map(() => "")); });
    await page.click("#txt .gap.c"); await page.waitForTimeout(40);
    ok((await page.$$eval("#menu button", bs => bs.map(b => b.textContent))).join(",") === "intet,komma,punktum,?", "fælles tegnmenu i R1-runden: intet · komma · punktum · ?");
    await page.keyboard.press("Escape");
    const gk = await page.evaluate(() => { const r = window.__rv, f = r.facit(1), k = r.T.m.gaps.findIndex(g => (g.gul || []).includes(",")); if (k >= 0) f[k] = ","; r.set(f); return k; });
    ok(gk >= 0, "K1's R1-runde har et sted, hvor komma bliver gult");
    await page.click("#bAfl"); await page.waitForTimeout(60);
    { const g = await page.evaluate(() => ({first: window.__rv.T.first, phase: window.__rv.T.phase, gul: [...document.querySelectorAll("#txt .gap.st-gul")].map(x => +x.dataset.g), bad: document.querySelectorAll("#txt .gap.st-bad").length, fb: document.getElementById("fb").innerText}));
      ok(g.first === true && g.phase === "done" && g.bad === 0, "komma i stedet for punktum mellem helsætninger: teksten er rigtig");
      ok(g.gul.length === 1 && g.gul[0] === gk && g.fb.includes("Her kan du sætte punktum eller bruge et bindeord – det gør sætningen tydeligere."), "kommaet markeres gult med beskeden"); }
    await page.close();
  }
  { /* elevversionen: ?test=1 virker ikke */
    const page = await newPage(browser, PROD + "?test=1&dintur=fra");
    ok(await page.evaluate(() => typeof window.__rv === "undefined"), "elevversionen: ?test=1 giver ingen testkrog");
    await page.click("#g8"); await okModal(page); await okModal(page);
    ok(!(await page.$eval("#sWorld", e => e.hidden)) && (await page.$eval("#gTxt", e => e.textContent)).length > 10, "elevversionen starter i byen med gåden");
    await page.close();
  }

  console.log("Bevægelse: tastatur (piletaster + WASD), klik for at gå, kollision");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8"); await okModal(page); await okModal(page);
    /* personerne står stille langt fra de felter, testen klikker på (de er ikke med i kollisionen, men et klik PÅ en person går til personen) */
    await page.evaluate(() => { const r = window.__rv; r.frysBeboere(true); r.BEB.filter(p => p.vi === 0).forEach((p, k) => r.flytPerson(p.id, 2.5 + k * 2, 13.5)); });
    await page.evaluate(() => { const r = window.__rv; r.G.p.x = 5.5; r.G.p.y = 8.5; });
    let p0 = await pos(page);
    await page.keyboard.down("ArrowRight"); await page.waitForTimeout(400); await page.keyboard.up("ArrowRight");
    let p1 = await pos(page); ok(p1.x - p0.x > 1, "piletast → højre (" + (p1.x - p0.x).toFixed(1) + " felter)");
    await page.keyboard.down("a"); await page.waitForTimeout(400); await page.keyboard.up("a");
    let p2 = await pos(page); ok(p1.x - p2.x > 1, "A → venstre");
    await page.keyboard.down("s"); await page.waitForTimeout(300); await page.keyboard.up("s");
    let p3 = await pos(page); ok(p3.y > p2.y + .5, "S → ned");
    /* kollision: op mod kanten */
    await page.evaluate(() => { const r = window.__rv; r.G.p.x = 8.5; r.G.p.y = 8.5; });
    await page.keyboard.down("w"); await page.waitForTimeout(2500); await page.keyboard.up("w");
    const pk = await pos(page); ok(pk.y > 1 && !(await page.evaluate(p => window.__rv.fast(Math.floor(p.x), Math.floor(p.y)), pk)), "kollision: W op mod huse/kant – spilleren står på et frit felt (y=" + pk.y.toFixed(2) + ")");
    /* klik for at gå */
    await page.evaluate(() => { const r = window.__rv; r.G.p.x = 3.5; r.G.p.y = 8.5; });
    await page.waitForTimeout(60);
    const tgt = [12, 9];
    const s = await page.evaluate(([x, y]) => window.__rv.skaerm(x, y), tgt);
    const box = await page.$eval("#cv", e => { const r = e.getBoundingClientRect(); return {x: r.left, y: r.top}; });
    await page.mouse.click(box.x + s.x, box.y + s.y);
    await page.waitForFunction(t => { const p = window.__rv.pos(); return Math.floor(p.x) === t[0] && Math.floor(p.y) === t[1] && !window.__rv.G.path.length; }, tgt, {timeout: 5000}).catch(() => {});
    const pc = await pos(page); ok(Math.floor(pc.x) === tgt[0] && Math.floor(pc.y) === tgt[1], "klik på et felt: spilleren går derhen (" + pc.x.toFixed(1) + "," + pc.y.toFixed(1) + ")");
    /* klik på en person: går derhen og taler */
    await undersoeg(page, "npc:0", "klik");
    ok((await st(page)).md.includes("Træner Hansen"), "klik på personen: spilleren går hen og taler med Træner Hansen");
    await okModal(page);
    /* minikort */
    await page.keyboard.press("m"); const m1 = await page.evaluate(() => window.__rv.G.mini); await page.keyboard.press("m");
    ok(m1 !== await page.evaluate(() => window.__rv.G.mini), "M slår minikortet til/fra");
    await page.close();
  }

  console.log("Mobil 390 px: tryk for at gå, opgave uden vandret rulning");
  {
    const page = await newPage(browser, GAME + "?test=1", {ctx: {viewport: {width: 390, height: 844}, deviceScaleFactor: 1, isMobile: true, hasTouch: true}});
    await page.tap("#g8"); await page.tap("#md [data-ok]"); await page.waitForTimeout(40); await page.tap("#md [data-ok]"); await page.waitForTimeout(40);
    ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 390, "byen: ingen vandret rulning på 390 px");
    if (process.env.MOBILBILLEDE) { await page.waitForTimeout(2300); await page.screenshot({path: process.env.MOBILBILLEDE}); }
    await page.evaluate(() => { const r = window.__rv; r.frysBeboere(true); r.BEB.filter(p => p.vi === 0).forEach((p, k) => r.flytPerson(p.id, 2.5 + k * 2, 13.5)); r.G.p.x = 3.5; r.G.p.y = 8.5; }); await page.waitForTimeout(60);
    const s = await page.evaluate(() => window.__rv.skaerm(7, 9)), box = await page.$eval("#cv", e => { const r = e.getBoundingClientRect(); return {x: r.left, y: r.top}; });
    await page.touchscreen.tap(box.x + s.x, box.y + s.y);
    await page.waitForFunction(() => { const p = window.__rv.pos(); return Math.floor(p.x) === 7 && Math.floor(p.y) === 9; }, null, {timeout: 4000}).catch(() => {});
    const p = await pos(page); ok(Math.floor(p.x) === 7 && Math.floor(p.y) === 9, "tryk på kortet: spilleren går derhen");
    await page.evaluate(() => window.__rv.teleport("K1-1")); await page.waitForTimeout(120);
    ok(!(await page.$eval("#prompt", e => e.hidden)), "knappen 'Undersøg' vises ved et sted (til touch)");
    await page.tap("#bAct"); await page.waitForTimeout(60); await page.tap("#md [data-ok]"); await page.waitForTimeout(80);
    ok((await st(page)).sec === "sPlay" && await page.evaluate(() => document.documentElement.scrollWidth) <= 390, "opgaven på 390 px uden vandret rulning");
    await page.tap("#area .gap.c"); await page.waitForTimeout(60);
    ok(await page.$eval("#menu", m => m.classList.contains("sheet") && m.getBoundingClientRect().bottom <= innerHeight + 1), "tegnmenuen ligger i bunden af skærmen");
    { const r = await page.$eval("#area .gap.c:not(.set)", g => { const b = g.getBoundingClientRect(); return [b.width, b.height]; }); ok(r[0] >= 24 && r[1] >= 24, "touch: mellemrummets trykflade er mindst 24×24 px (" + r.map(Math.round).join("×") + ")"); }
    await page.close();
  }

  console.log("Logget ind: svar logges (store tekster som rundens regel), fremskridt på serveren");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.fill("#lc", "482913"); await page.fill("#la", "Lynræv-17"); await page.fill("#lp", "1234"); await page.click("#fLogin button");
    await page.waitForFunction(() => !document.getElementById("ov").hidden);
    ok((await page.$eval("#who", e => e.textContent)) === "Lynræv-17", "logget ind som kaldenavn");
    await okModal(page); await okModal(page);
    ok(await spilKvarter(page, 0, {}, {}), "logget ind: kvarter 1 spillet igennem");
    await page.waitForTimeout(1200);
    const calls = await page.evaluate(() => window.__mock.calls);
    const ra = calls.filter(c => c[0] === "record_answer").map(c => c[1]);
    ok(ra.some(a => a.p_qid === "ST-K1-R1" && a.p_bane === "R1") && ra.some(a => a.p_qid === "ST-K1-R2" && a.p_bane === "R2"), "store tekst logget: qid ST-K1-R1 (bane R1) og ST-K1-R2 (bane R2)");
    ok(ra.some(a => a.p_qid === "S1-1" && a.p_bane === "R1"), "sporopgaver logges til læreren (qid S1-1, bane R1)");
    ok(ra.length >= 4 && ra.every(a => /^R([1-9]|10)$/.test(a.p_bane) && a.p_context), "alle svar har bane R1–R10 og delregel (" + ra.length + " svar)");
    const gt = calls.filter(c => c[0] === "rv_gem_tekst");
    const dt = gt.filter(c => !/Sætningssmeden/.test(c[1].p_opgave)), sm = gt.filter(c => /Sætningssmeden/.test(c[1].p_opgave));
    ok(dt.length === 1 && dt[0][1].p_bane === "R2" && Array.isArray(dt[0][1].p_markeringer), "Din tur gemt hos læreren (rv_gem_tekst, R2)");
    ok(sm.length === 1 && sm[0][1].p_bane === "R4" && sm[0][1].p_tekst === SMED_TXT[0] && /HS\+LS/.test(sm[0][1].p_opgave) && Array.isArray(sm[0][1].p_markeringer), "Sætningssmeden: sætningen gemt hos læreren som Din tur (rv_gem_tekst, R4, konstruktion i opgaveteksten)");
    ok((await page.evaluate(() => window.__mock.sigErr)).length === 0, "ingen ukendte/manglende parametre");
    const fr = await page.evaluate(() => window.__mock.fremskridt);
    ok(fr && fr.story && fr.story.laas && fr.story.laas[0] && fr.by && fr.by.k.K1 && fr.by.k.K1.stDone && JSON.stringify(fr).length < 20000, "fremskridt (by, ledetråde, lås) gemt på serveren (" + JSON.stringify(fr || {}).length + " tegn)");
    await page.close();
    const p2 = await newPage(browser, GAME + "?test=1", {seed: {fremskridt: fr}});
    await p2.fill("#lc", "482913"); await p2.fill("#la", "Lynræv-17"); await p2.fill("#lp", "1234"); await p2.click("#fLogin button");
    await p2.waitForFunction(() => !document.getElementById("sWorld").hidden);
    ok(await p2.evaluate(() => window.__rv.SV.story.laas[0] && !window.__rv.fast(23, 8) && window.__rv.maal(1) === "npc"), "anden computer: låsen er åben, og Avisen venter");
    await p2.close();
  }

  console.log("Lærerside (uændret): opsamling og tekster");
  {
    const page = await newPage(browser, TEACH);
    await page.waitForSelector("#vClass[data-klar]");
    const rep = await page.$eval("#rep", e => e.innerText);
    ok(rep.includes("Arbejd videre med") && rep.includes("Hold til Grammatip") && rep.includes("Elevprofiler"), "lærersiden virker (opsamling)");
    ok((await page.evaluate(() => window.__mock.sigErr)).length === 0, "lærersiden: ingen ukendte parametre");
    await page.close();
  }

  console.log("v3 §4: personer, der går rundt (ruter, nærhed, ingen blokerer vejen)");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8"); await okModal(page); await okModal(page);
    const B = await page.evaluate(() => window.__rv.beb());
    ok([0, 1, 2, 3, 4].every(vi => B.filter(b => b.vi === vi).length === 4), "4 personer i hvert kvarter (" + B.length + ")");
    const rt = await page.evaluate(() => { const r = window.__rv, alle = r.BEB.map(p => p.m.rute.celler); return {fri: alle.every(c => c.every(([x, y]) => !r.V.fast(r.WD, x, y, []))), kv: r.BEB.every(p => p.m.rute.celler.every(([x, y]) => r.WD.dist[y * r.V.W + x] === p.vi)), naboer: alle.every(c => c.every((f, i) => { const g = c[(i + 1) % c.length]; return Math.abs(f[0] - g[0]) + Math.abs(f[1] - g[1]) === 1; })), lang: alle.every(c => c.length >= 6)}; });
    ok(rt.fri && rt.kv, "ruterne går kun på frie felter og bliver i personens eget kvarter (porte lukket)");
    ok(rt.naboer && rt.lang, "ruterne er sammenhængende løkker (felt til nabofelt)");
    ok(await page.evaluate(() => { const r = window.__rv; return r.BEB.every(p => !r.fast(Math.floor(p.m.x), Math.floor(p.m.y))); }), "personerne er ikke med i kollisionen (deres felt er frit)");
    await page.evaluate(() => { const r = window.__rv; r.G.p.x = 3.5; r.G.p.y = 7.5; });
    const f0 = (await page.evaluate(() => window.__rv.beb())).filter(b => b.vi === 0 && Math.hypot(b.x - 3.5, b.y - 7.5) > 4);
    await page.waitForTimeout(2500);
    const f1 = await page.evaluate(() => window.__rv.beb());
    const flyttet = f0.filter(b => { const n = f1.find(x => x.id === b.id); return Math.hypot(n.x - b.x, n.y - b.y) > .5; }).length;
    ok(f0.length >= 2 && flyttet >= f0.length - 1, "personerne går rundt (" + flyttet + " af " + f0.length + " har flyttet sig på 2,5 sek.)");
    /* nærhed: gå tæt på Lille Oscar → han stopper og siger noget */
    await page.evaluate(() => window.__rv.tilPerson("K1-B3")); await page.waitForTimeout(300);
    let o = (await page.evaluate(() => window.__rv.beb())).find(b => b.id === "K1-B3");
    ok(o.staa && o.boble && /drible|Skyggen|stave/.test(o.boble), "tæt på en person: personen stopper og siger en kort replik (\"" + o.boble + "\")");
    ok(await page.evaluate(() => window.__rv.naer()) === "K1-B3" && (await page.$eval("#bAct", b => b.textContent)).includes("Tal med Lille Oscar"), "knappen siger 'Tal med Lille Oscar'");
    ok((await page.$eval("#sr", e => e.textContent)).startsWith("Lille Oscar:"), "repliken læses op for skærmlæsere");
    await page.waitForTimeout(900); await page.screenshot({path: path.join(SHOTS, "5_personer.png")});
    await page.keyboard.press("e"); await page.waitForTimeout(80);
    ok(!(await st(page)).ov, "E hos en person uden opgave: ny replik i en taleboble – ingen pop-up");
    await page.evaluate(() => { const r = window.__rv; r.G.p.x = 3.5; r.G.p.y = 7.5; }); await page.waitForTimeout(200);
    o = (await page.evaluate(() => window.__rv.beb())).find(b => b.id === "K1-B3");
    ok(!o.staa, "når spilleren går væk, går personen videre");
    /* ingen blokerer vejen: spilleren går lige igennem en person */
    const gen = await page.evaluate(() => { const r = window.__rv; for (const p of r.BEB.filter(p => p.vi === 0)) { const c = p.m.rute.celler; for (let i = 0; i < c.length; i++) { const [x, y] = c[i]; if ([1, 2, 3].every(d => !r.fast(x + d, y)) && !r.fast(x - 1, y)) return {id: p.id, x, y}; } } return null; });
    if (gen) {
      await page.evaluate(g => { const r = window.__rv; r.flytPerson(g.id, g.x + 1.5, g.y + .5); r.G.p.x = g.x + .5; r.G.p.y = g.y + .5; }, gen);
      await page.keyboard.down("ArrowRight"); await page.waitForTimeout(550); await page.keyboard.up("ArrowRight");
      ok((await pos(page)).x > gen.x + 2.2, "spilleren går lige igennem " + gen.id + " – ingen person spærrer vejen (x=" + (await pos(page)).x.toFixed(1) + ")");
    } else ok(false, "fandt ingen ret strækning til gennemgangstesten");
    /* klik på en person: spilleren går derhen, personen venter, og samtalen starter */
    await page.evaluate(() => { const r = window.__rv; r.G.p.x = 3.5; r.G.p.y = 7.5; r.G.mini = false; });
    /* et felt på Selmas rute, der er synligt på skærmen og mindst 3 felter fra spilleren */
    const cel = await page.evaluate(() => { const r = window.__rv, p = r.beb().find(b => b.id === "K1-B2"); return p.celler.find(([x, y]) => { const s = r.skaerm(x, y); return s.x > 40 && s.y > 60 && s.x < r.G.w - 40 && s.y < r.G.h - 70 && Math.hypot(x + .5 - 3.5, y + .5 - 7.5) > 3; }); });
    await page.evaluate(([x, y]) => window.__rv.flytPerson("K1-B2", x + .5, y + .5), cel);
    const sk = await page.evaluate(([x, y]) => window.__rv.skaerm(x, y), cel); const box = await page.$eval("#cv", e => { const r = e.getBoundingClientRect(); return {x: r.left, y: r.top}; });
    await page.mouse.click(box.x + sk.x, box.y + sk.y);
    await page.waitForFunction(() => !document.getElementById("ov").hidden, null, {timeout: 6000}).catch(() => {});
    ok((await st(page)).md.includes("Holdkaptajn Selma"), "klik på en person: spilleren går hen, og personen giver sin lille opgave");
    /* lille opgave fra banken */
    const c0 = await page.evaluate(() => window.__rv.SV.coins);
    await okModal(page); ok((await st(page)).sec === "sPlay", "den lille opgave er en bankopgave (opgave-UI)");
    ok(await loesAlt(page, {}, {}) === "by", "den lille opgave løst – tilbage i byen");
    ok(await page.evaluate(() => window.__rv.SV.coins) > c0 && (await page.evaluate(() => window.__rv.beb())).find(b => b.id === "K1-B2").marker === null, "mønter for den lille opgave, og ✎ forsvinder (pause før næste)");
    await page.close();
  }

  console.log("v3 §4: quests (sedler, skilt, jagt med nedtælling) – spærrer ikke missionen");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8"); await okModal(page); await okModal(page);
    const m0 = await page.evaluate(() => window.__rv.maal(0)), g0 = await page.$eval("#gTxt", e => e.textContent);
    ok((await page.evaluate(() => window.__rv.beb())).find(b => b.id === "K1-B0").marker === "★", "quest-giveren har ★ over hovedet");
    await page.evaluate(() => window.__rv.tilPerson("K1-B0")); await page.waitForTimeout(150); await page.keyboard.press("e"); await page.waitForTimeout(80);
    let s = await st(page);
    ok(s.md.includes("Sedler uden stop") && s.md.includes("Belønning") && s.md.includes("Fløjtemærket") && s.md.includes("frivillig"), "quest-kort (Blooket-stil): titel, én forklaring, belønning og mærke");
    await page.waitForTimeout(300); await page.screenshot({path: path.join(SHOTS, "6_quest.png")});
    await okModal(page);
    let ting = (await page.evaluate(() => window.__rv.objs())).filter(o => o.type === "qting" && o.vi === 0);
    ok(ting.length === 3 && ting.every(t => t.marker === "★"), "tre sedler (★) dukker op i kvarteret");
    ok(await page.evaluate(() => window.__rv.maal(0)) === m0 && (await page.$eval("#gTxt", e => e.textContent)) === g0, "questen ændrer ikke missionens mål eller gåde");
    const c0 = await page.evaluate(() => window.__rv.SV.coins);
    for (const t of ting) { await undersoeg(page, t.id, "E"); await okModal(page); ok(await loesEn(page), "seddel " + t.id.split(":").pop() + " rettet"); if (t !== ting[ting.length - 1]) ok(!(await st(page)).ov, "efter seddel " + t.id.split(":").pop() + ": tilbage i byen"); }
    s = await st(page);
    ok(s.md.includes("Quest klaret") && s.md.includes("Fløjtemærket"), "tre sedler rettet: quest klaret med mærke");
    await okModal(page);
    const q1 = await page.evaluate(() => ({q: window.__rv.quest("K1-Q1"), m: window.__rv.SV.maerker, c: window.__rv.SV.coins}));
    ok(q1.q.s === "done" && q1.m["K1-Q1"] && q1.c >= c0 + 15, "quest gemt som klaret; mærke i notesbogen; mønter (+" + (q1.c - c0) + ")");
    ok((await page.evaluate(() => window.__rv.objs())).filter(o => o.type === "qting").length === 0 && await page.evaluate(() => window.__rv.maal(0)) === m0, "sedlerne er væk, og missionens mål er det samme");
    /* skilt: find skiltet, ret det, gå tilbage */
    await page.evaluate(() => window.__rv.tilPerson("K1-B1")); await page.waitForTimeout(150); await page.keyboard.press("e"); await page.waitForTimeout(60);
    ok((await st(page)).md.includes("Kioskens skilt"), "Kioskdamen Ruth tilbyder questen 'Kioskens skilt'"); await okModal(page);
    const sk = (await page.evaluate(() => window.__rv.objs())).filter(o => o.type === "qting" && o.vi === 0);
    ok(sk.length === 1, "skiltet (★) står et sted i kvarteret");
    await undersoeg(page, sk[0].id, "E"); await okModal(page); await loesEn(page);
    ok((await page.evaluate(() => window.__rv.quest("K1-Q2"))).s === "klar" && (await page.evaluate(() => window.__rv.beb())).find(b => b.id === "K1-B1").marker === "★", "skiltet rettet → gå tilbage til Ruth (★)");
    await page.evaluate(() => window.__rv.tilPerson("K1-B1")); await page.waitForTimeout(150); await page.keyboard.press("e"); await page.waitForTimeout(60);
    ok((await st(page)).md.includes("Kioskhjælper") && (await page.evaluate(() => window.__rv.quest("K1-Q2"))).s === "done", "tilbage hos Ruth: quest klaret med mærket Kioskhjælper");
    await okModal(page);
    await page.keyboard.press("n"); await page.waitForTimeout(40);
    { const nb = (await st(page)).md; ok(nb.includes("Mærker") && nb.includes("Fløjtemærket") && nb.includes("Kioskhjælper") && nb.includes("Sedler uden stop: ✓"), "notesbogen viser mærkerne og quests"); }
    await okModal(page);
    /* jagt med nedtælling (Avisen) */
    ok(await page.evaluate(() => window.__rv.aabnKvarter(1)), "testkrog: Avisen åben");
    await page.evaluate(() => window.__rv.tilPerson("K2-B0")); await page.waitForTimeout(150); await page.keyboard.press("e"); await page.waitForTimeout(60);
    ok((await st(page)).md.includes("75 sekunder"), "Avisbuddet Bilal: jagt med nedtælling (75 sek.)"); await okModal(page);
    await page.waitForTimeout(1200);
    ok(/⏱ 7\d s · 📰 0\/4/.test(await page.$eval("#jagtHud", e => e.hidden ? "" : e.textContent)), "uret tæller ned over kortet (" + await page.$eval("#jagtHud", e => e.textContent) + ")");
    let J = (await page.evaluate(() => window.__rv.objs())).filter(o => o.type === "jagtting");
    ok(J.length === 4, "fire aviser ligger i kvarteret");
    await page.evaluate(o => { const r = window.__rv; r.G.p.x = o.x + .5; r.G.p.y = o.y + .5; }, J[0]); await page.waitForTimeout(150);
    ok((await page.evaluate(() => window.__rv.objs())).filter(o => o.type === "jagtting").length === 3, "gå hen over en avis: den samles op");
    await page.evaluate(() => window.__rv.saetJagtTid(.4)); await page.waitForTimeout(600);
    ok((await st(page)).md.includes("Tiden løb ud") && (await page.evaluate(() => window.__rv.quest("K2-Q1"))).s === "tilbud" && await page.$eval("#jagtHud", e => e.hidden), "tiden løber ud: ingen belønning, prøv igen hos Bilal");
    await okModal(page);
    await page.evaluate(() => window.__rv.tilPerson("K2-B0")); await page.waitForTimeout(150); await page.keyboard.press("e"); await page.waitForTimeout(60); await okModal(page);
    J = (await page.evaluate(() => window.__rv.objs())).filter(o => o.type === "jagtting");
    for (const o of J) { await page.evaluate(o => { const r = window.__rv; r.G.p.x = o.x + .5; r.G.p.y = o.y + .5; }, o); await page.waitForTimeout(120); }
    ok((await st(page)).md.includes("Alle fundet"), "alle fire aviser fundet inden tiden: sidste skridt er en tekst");
    await okModal(page); await loesEn(page);
    ok((await st(page)).md.includes("Lynbud") && (await page.evaluate(() => window.__rv.quest("K2-Q1"))).s === "done" && await page.evaluate(() => !!window.__rv.SV.maerker["K2-Q1"]), "jagten klaret: mærket Lynbud");
    await okModal(page);
    ok(await page.$eval("#jagtHud", e => e.hidden), "uret er væk efter jagten");
    await page.close();
  }

  console.log("v3 §4: Sætningssmeden (K1 HS+LS) – korrekt, forkert, længere end kravet og doven elev");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8"); await okModal(page); await okModal(page);
    ok(await page.evaluate(() => window.__rv.klarTilStor(0)) === "st", "testkrog: K1 klar til den store tekst");
    await undersoeg(page, "st:0", "E"); await loesAlt(page, {}, {});
    ok(await page.evaluate(() => window.__rv.maal(0)) === "smed" && (await page.$eval("#gTxt", e => e.textContent)).includes("Sætningssmeden"), "efter den store tekst: missionens næste mål er Sætningssmeden (gåden siger det)");
    ok((await page.evaluate(() => window.__rv.objs())).find(o => o.id === "smed:0").marker === "!", "smeden har ! over sig");
    { const sp = await page.evaluate(() => { const r = window.__rv; return r.SMEDPOS.map((p, vi) => p && !r.V.fast(r.WD, p[0], p[1], []) && r.WD.dist[p[1] * r.V.W + p[0]] === vi && !r.WD.slots.some(s => Math.abs(s.x - p[0]) <= 1 && Math.abs(s.y - p[1]) <= 1)); });
      ok(sp.length === 5 && sp.every(Boolean), "smedjen står på et frit felt i hvert kvarter, ikke klos op ad et sted"); }
    await undersoeg(page, "dintur:0", "E");
    ok((await st(page)).md.includes("Sætningssmeden"), "Din tur-personen sender eleven til smeden først"); await okModal(page);
    await undersoeg(page, "smed:0", "E");
    ok((await st(page)).sec === "sSmed" && (await page.$eval("#smKrav", e => e.innerText)).includes("hovedsætning") && (await page.$eval("#smKrav", e => e.innerText)).includes("ledsætning"), "smeden viser kravet: hovedsætning + ledsætning");
    const coins = () => page.evaluate(() => window.__rv.SV.coins);
    const tjek = async t => { await page.fill("#smText", t); await page.click("#smCheck"); await page.waitForTimeout(40); return page.evaluate(() => ({err: document.getElementById("smErr").textContent, out: document.getElementById("smOut").innerText, fejl: document.querySelectorAll("#smOut .mark.fejl").length, hs: document.querySelectorAll("#smOut .smtxt .del.HS").length, ls: document.querySelectorAll("#smOut .smtxt .del.LS").length, videre: !!document.getElementById("smVidere"), spring: !!document.getElementById("smSpring")})); };
    let c = await coins();
    /* doven elev: volapyk, for kort, eksemplet, samme ord – ingen analyse, ingen mønter */
    for (const [t, navn] of [["Asdf qwer, fordi zxcv ghjk lkjh poiu.", "volapyk"], ["Bla bla bla, fordi bla bla bla.", "bla bla"], ["Jeg er, at jeg er.", "for kort"], ["Vi blev på banen, fordi kampen ikke var slut.", "smedens eksempel"], ["Han løb og løb og løb, fordi han løb og løb.", "samme ord igen"]]) {
      const r = await tjek(t); ok(r.err && !r.videre && !r.out, "doven elev (" + navn + "): afvist uden analyse – \"" + r.err + "\"");
    }
    ok(await coins() === c && !(await page.evaluate(() => window.__rv.SV.by.k.K1.sm)), "doven elev: ingen mønter, smeden er ikke klaret");
    ok(!(await tjek("Asdf qwer, fordi zxcv ghjk lkjh poiu.")).spring, "volapyk tæller ikke som forsøg (ingen 'gå videre'-knap)");
    /* forkert: manglende startkomma */
    let r = await tjek("Vi tog hjem fra træningen fordi det begyndte at regne.");
    ok(!r.videre && r.out.includes("Næsten") && /komma foran .fordi/.test(r.out) && r.fejl === 1, "forkert sætning (mangler startkomma): 'Næsten!', rødt komma-mærke og forklaring");
    ok(r.hs >= 1 && r.ls >= 1 && r.out.includes("hovedsætning") && r.out.includes("ledsætning"), "analysen farver hovedsætning og ledsætning");
    ok(await coins() === c, "forkert sætning: ingen mønter");
    r = await tjek("Vi tog hjem fra træningen. Det begyndte at regne.");
    ok(r.err.includes("én sætning"), "to sætninger: smeden beder om præcis én");
    r = await tjek("Vi tog hjem fra træningen, og det begyndte at regne meget.");
    ok(!r.videre && r.out.includes("anden konstruktion"), "korrekte kommaer, men uden ledsætning: smeden beder om konstruktionen");
    r = await tjek("vi tog hjem fra træningen, fordi det begyndte at regne");
    ok(!r.videre && /stort bogstav/.test(r.out) && r.spring, "lille begyndelsesbogstav og intet punktum: sikker fejl; efter 3 rigtige forsøg kan eleven gå videre uden mønter");
    /* korrekt */
    r = await tjek(SMED_TXT[0]);
    ok(r.videre && r.out.includes("hovedsætning + ledsætning") && r.fejl === 0, "korrekt HS+LS: godkendt med ros (" + r.out.split("\n")[2] + ")");
    ok(await coins() === c + 10 && await page.evaluate(() => window.__rv.SV.by.k.K1.sm), "korrekt: +10 mønter, smeden klaret");
    await page.waitForTimeout(300); await page.screenshot({path: path.join(SHOTS, "7_smed.png")});
    c = await coins();
    r = await tjek(SMED_TXT[0]);
    ok(r.videre && await coins() === c && r.out.includes("smedet før"), "samme sætning igen: ingen nye mønter");
    /* længere end kravet: HS + 2 LS i K1 → ekstra mønter og mærket Mestersmed */
    r = await tjek("Træneren sagde, at vi skulle løbe, fordi kampen var tæt.");
    ok(r.out.includes("Mestersmed") && await coins() === c + 3 + 8 && await page.evaluate(() => !!window.__rv.SV.maerker["SM-K1"]), "længere korrekt konstruktion end krævet: +3 +8 mønter og mærket Mestersmed");
    await page.click("#smVidere"); await page.waitForTimeout(40);
    ok((await st(page)).md.includes("Næste skridt") && await page.evaluate(() => window.__rv.maal(0)) === "dintur", "videre: missionens næste skridt er Din tur");
    await okModal(page);
    /* K2 kræver ledsætningen først */
    await page.evaluate(() => window.__rv.aabnKvarter(1));
    await undersoeg(page, "smed:1", "E");
    r = await tjek("Vi læste hele avisen i går, fordi forsiden var spændende.");
    ok(!r.videre && r.out.includes("anden konstruktion") && r.out.includes("ledsætning først"), "Avisen: HS+LS er ikke nok – smeden vil have ledsætningen først");
    r = await tjek(SMED_TXT[1]); ok(r.videre, "Avisen: ledsætning først + hovedsætning godkendt");
    await page.click("#smVidere"); await page.waitForTimeout(40); while ((await st(page)).ov) await okModal(page);
    await page.close();
  }
  { /* doven elev kan gå videre uden mønter efter 3 ægte forsøg – men aldrig med volapyk */
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g7"); await okModal(page); await okModal(page);
    await page.evaluate(() => window.__rv.klarTilStor(0)); await undersoeg(page, "st:0", "E"); await loesAlt(page, {}, {});
    await undersoeg(page, "smed:0", "E");
    for (let i = 0; i < 4; i++) { await page.fill("#smText", "Qwrt zxcv, fordi plkm nbvc trew."); await page.click("#smCheck"); await page.waitForTimeout(20); }
    ok(!(await page.$("#smSpring")), "fire gange volapyk: ingen vej udenom");
    /* A3: samme tekst 3 gange (også med Enter) tæller som ÉT forsøg */
    for (let i = 0; i < 3; i++) { await page.fill("#smText", "Vi gik hjem fra træningen fordi det regnede meget."); await page.focus("#smText"); await page.keyboard.press("Enter"); await page.waitForTimeout(20); }
    ok(!(await page.$("#smSpring")) && (await page.$eval("#smOut", e => e.innerText)).includes("ikke ændret"), "A3: samme sætning 3× (Enter): ingen 'gå videre', og smeden siger, at sætningen ikke er ændret");
    /* A4: ordsalat og indholdstomme sætninger tæller ikke som forsøg */
    for (const t of ["Hund kat bil, at hus træ sko mus.", "Jeg siger nu, at jeg siger noget mere.", "Jeg ved, at du ved, at jeg ved det nu."]) { await page.fill("#smText", t); await page.click("#smCheck"); await page.waitForTimeout(20); }
    ok(!(await page.$("#smSpring")), "A4: ordsalat og tomme sætninger giver ingen vej udenom");
    for (const t of ["Vi gik hjem fra træningen fordi det regnede rigtig meget.", "Vi gik hjem fra træningen fordi det sneede rigtig meget."]) { await page.fill("#smText", t); await page.click("#smCheck"); await page.waitForTimeout(20); }
    const c = await page.evaluate(() => window.__rv.SV.coins);
    ok(!!(await page.$("#smSpring")), "efter 3 forskellige ægte forsøg: 'Gå videre uden mønter'");
    await page.click("#smSpring"); await page.waitForTimeout(40);
    ok(await page.evaluate(() => window.__rv.SV.by.k.K1.sm && window.__rv.SV.by.k.K1.smSprang) && await page.evaluate(() => window.__rv.SV.coins) === c && await page.evaluate(() => window.__rv.maal(0)) === "dintur", "sprunget over: ingen mønter, missionen fortsætter");
    await page.close();
  }


  console.log("v3 pakke 1 · A2: elevkoden ligger i en IIFE (intet konsolsnyd)");
  {
    const page = await newPage(browser, PROD);
    const g = await page.evaluate(() => ["kst", "startAs", "addCoins", "afterLock", "finale", "pushNow", "gaaTil", "S", "SV", "G", "__rv"].filter(n => typeof window[n] !== "undefined"));
    ok(g.length === 0, "elevversionen: typeof window.kst === \"undefined\" (heller ikke startAs, addCoins, pushNow, S, SV, __rv)" + (g.length ? " – fundet: " + g.join(", ") : ""));
    await page.click("#g8"); await page.waitForTimeout(200);
    ok(await page.evaluate(() => typeof window.kst === "undefined" && !document.getElementById("sWorld").hidden), "elevversionen virker stadig (gæst kommer ind i byen)");
    await page.close();
    const p2 = await newPage(browser, GAME + "?test=1");
    ok(await p2.evaluate(() => typeof window.kst === "undefined" && typeof window.__rv === "object" && typeof window.__rv.objs === "function" && Array.isArray(window.__rv.objs())), "testversionen: window.kst findes ikke, men testkrogen window.__rv virker");
    await p2.close();
  }

  console.log("v3 pakke 1 · A1: fremskridt slettes ikke, når hentningen fejler (REVIEW_V3_A t6)");
  const SRV6 = {coins: 321, story: {intro: true, kap: {}, spor: {}, laas: {0: true, 1: true}, slut: false}, by: {k: {K1: {ank: true, stDone: true, sm: true, dt: true}, K2: {ank: true, stDone: true, sm: true, dt: true}}, q: {}, lille: {}}};
  const login = async (page, vent) => { await page.fill("#lc", "482913"); await page.fill("#la", "Lynræv-17"); await page.fill("#lp", "1234"); await page.click("#fLogin button"); if (vent !== false) await page.waitForFunction(() => !document.getElementById("ov").hidden || !document.getElementById("sWorld").hidden, null, {timeout: 8000}); };
  const gemKald = page => page.evaluate(() => window.__mock.calls.filter(c => c[0] === "rv_gem_fremskridt").map(c => c[1].p_fremskridt));
  {
    /* hentningen fejler hver gang (ny computer, ustabilt net) */
    const page = await newPage(browser, GAME + "?test=1", {seed: {fremskridt: SRV6, fail: {rv_hent_fremskridt: true}}});
    await login(page);
    const s0 = await st(page);
    ok(s0.ov && s0.md.includes("kunne ikke hentes") && s0.md.includes("intet bliver gemt"), "hentning fejler 3 gange: tydelig besked om, at fremskridtet ikke kunne hentes");
    ok((await page.evaluate(() => window.__mock.calls.filter(c => c[0] === "rv_hent_fremskridt").length)) === 3, "klienten prøver at hente 3 gange");
    while ((await st(page)).ov) await okModal(page);
    await page.evaluate(() => { window.__rv.SV.coins += 5; }); await page.keyboard.press("n"); await page.waitForTimeout(40); while ((await st(page)).ov) await okModal(page);
    await page.evaluate(() => window.__rv.updateGaade());
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide"))); await page.waitForTimeout(400);
    await page.click("#bOut"); await page.waitForTimeout(400);
    ok((await gemKald(page)).length === 0, "intet rv_gem_fremskridt, så længe hentningen ikke er lykkedes (heller ikke ved pagehide og log ud)");
    const srv = await page.evaluate(() => window.__mock.fremskridt);
    ok(srv.coins === 321 && srv.story.laas[0] && srv.story.laas[1], "serveren har stadig 321 mønter og 2 låse");
    await page.close();
  }
  {
    /* hentningen fejler 2 gange og lykkes 3. gang: ingen besked, serverens fremskridt hentes */
    const page = await newPage(browser, GAME + "?test=1", {seed: {fremskridt: SRV6, fail: {rv_hent_fremskridt: 2}}});
    await login(page); await page.waitForTimeout(300);
    ok(!(await st(page)).md.includes("kunne ikke hentes") && await page.evaluate(() => window.__rv.SV.coins === 321 && window.__rv.SV.story.laas[1] && !window.__rv.fast(47, 8)), "2 fejl + 1 succes: fremskridtet hentes (321 mønter, Avisens port åben)");
    await page.evaluate(() => { window.__rv.SV.coins -= 21; window.__rv.SV.owned.push("roed"); window.dispatchEvent(new PageTransitionEvent("pagehide")); }); await page.waitForTimeout(400);
    const g = await gemKald(page);
    ok(g.length >= 1 && g[g.length - 1].coins === 300, "A9: pagehide gemmer straks (rv_gem_fremskridt med 300 mønter)");
    ok((await page.evaluate(() => window.__mock.fremskridt.coins)) === 300, "server: køb på samme stade gemmes (færre mønter), ikke max");
    await page.close();
  }
  {
    /* hentningen fejler ved login, men lykkes i baggrunden: flettes, og så gemmes der igen */
    const page = await newPage(browser, GAME + "?test=1", {seed: {fremskridt: SRV6, fail: {rv_hent_fremskridt: 3}}});
    await login(page); while ((await st(page)).ov) await okModal(page);
    ok(await page.evaluate(() => !window.__rv.SV.story.laas[0]), "før baggrundshentningen: kun den lokale (tomme) stilling");
    await page.waitForFunction(() => window.__rv.SV.story.laas[1] === true, null, {timeout: 20000}).catch(() => {});
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({c: window.__rv.SV.coins, l: window.__rv.SV.story.laas, srv: window.__mock.fremskridt, n: window.__mock.calls.filter(c => c[0] === "rv_gem_fremskridt").length}));
    ok(r.c === 321 && r.l[0] && r.l[1] && r.n >= 1 && r.srv.coins === 321 && r.srv.by.k.K2.stDone, "baggrundshentning efter 15 s: serverens fremskridt flettes ind, og der gemmes igen (" + r.n + " gem)");
    await page.close();
  }
  {
    /* gammel klient / to faner: en tom eller ældre stilling må ikke overskrive serveren (mocken fletter som sql/v3_flet_fremskridt.sql) */
    const page = await newPage(browser, GAME + "?test=1", {seed: {fremskridt: SRV6}});
    await login(page); while ((await st(page)).ov) await okModal(page);
    const tok = await page.evaluate(() => window.__rv.S.token);
    const r = await page.evaluate(async tok => {
      const sb = window.supabase.createClient();
      const a = await sb.rpc("rv_gem_fremskridt", {p_token: tok, p_fremskridt: {coins: 0, story: {intro: true, laas: {}}, by: {k: {K3: {ank: true, fundet: {"K3-1": true}}}, q: {}}}});
      const b = await sb.rpc("rv_gem_fremskridt", {p_token: "falsk", p_fremskridt: {coins: 9999}});
      const c = await sb.rpc("rv_hent_fremskridt", {p_token: "falsk"});
      return {a: a.error, b: b.error && b.error.message, c: c.error && c.error.message, srv: window.__mock.fremskridt};
    }, tok);
    ok(!r.a && r.srv.coins === 321 && r.srv.story.laas[0] && r.srv.story.laas[1] && r.srv.by.k.K2.stDone && r.srv.by.k.K3.fundet["K3-1"], "ældre fane gemmer: serveren fletter (beholder 321 mønter og låse, lægger det nye fund til)");
    ok(/udløbet/.test(r.b || "") && /udløbet/.test(r.c || ""), "mocken afviser ukendt token som serveren (gem og hent)");
    await page.evaluate(() => window.__mock.udloeb());
    await page.evaluate(() => { window.__rv.SV.coins += 1; window.dispatchEvent(new PageTransitionEvent("pagehide")); }); await page.waitForTimeout(400);
    ok((await page.evaluate(() => window.__mock.fremskridt.coins)) === 321, "udløbet token: intet gemmes");
    await page.close();
  }

  console.log("v3 pakke 1 · A4: Sætningssmeden kræver emne og indhold (reviewerens tomme sætninger)");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8"); await okModal(page); await okModal(page);
    const tilSmed = async vi => { await page.evaluate(vi => { const r = window.__rv; r.aabnKvarter(vi); r.klarTilStor(vi); r.SV.by.k[r.KV[vi].id].stDone = true; r.updateGaade(); }, vi); await undersoeg(page, "smed:" + vi, "E"); };
    const tjek = async t => { await page.fill("#smText", t); await page.click("#smCheck"); await page.waitForTimeout(40); return page.evaluate(() => ({err: document.getElementById("smErr").textContent, videre: !!document.getElementById("smVidere"), out: document.getElementById("smOut").innerText})); };
    const c0 = await page.evaluate(() => window.__rv.SV.coins);
    await tilSmed(0);
    for (const t of ["Jeg siger nu, at jeg siger noget mere.", "Jeg ved, at du ved, at jeg ved det nu.", "Manden, som er en mand, er en mand der.", "Blå kage løber, fordi stol synger grønt."]) {
      const r = await tjek(t); ok(r.err && !r.videre, "tom/emneløs sætning afvist: \"" + t + "\" → \"" + r.err.slice(0, 70) + "…\"");
    }
    ok((await tjek("Blå kage løber, fordi stol synger grønt.")).err.includes("Brug fx ordene"), "emne-tjekket foreslår kvarterets nøgleord");
    ok((await tjek("Vi blev længe på banen, fordi Viggo ledte efter boldene.")).videre, "en rigtig sætning om kvarteret godkendes");
    await page.click("#smVidere"); await page.waitForTimeout(40); while ((await st(page)).ov) await okModal(page);
    await tilSmed(4);
    const r = await tjek("Lydmanden, som stod ved pulten, fortalte, at Skyggen var gået, fordi lampen blev rød.");
    ok(r.videre, "Studiet: lang korrekt sætning med emne godkendt");
    { /* A8: resultatet ligger ikke under skærmkanten */
      const b = await page.evaluate(() => { const e = document.getElementById("smVidere").getBoundingClientRect(); return {bund: e.bottom, h: innerHeight}; });
      ok(b.bund <= b.h + 1, "A8: 'Videre →' er synlig uden at rulle (" + Math.round(b.bund) + " ≤ " + b.h + " px)"); }
    ok(await page.evaluate(() => window.__rv.SV.coins) > c0, "mønter for de godkendte sætninger");
    await page.close();
  }

  console.log("v3 pakke 1 · A5/A6/A7/A11: jagt, skilte og trykfejl");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8"); await okModal(page); await okModal(page);
    await page.evaluate(() => window.__rv.aabnKvarter(1));
    await page.evaluate(() => { window.__rv.frysBeboere(true); window.__rv.tilPerson("K2-B0"); }); await page.waitForTimeout(150); await page.keyboard.press("e"); await page.waitForTimeout(60); await okModal(page);
    await page.waitForTimeout(100);
    const t0 = await page.evaluate(() => window.__rv.jagt.tid);
    await page.keyboard.press("n"); await page.waitForTimeout(1500);
    const t1 = await page.evaluate(() => window.__rv.jagt.tid);
    ok(t0 - t1 >= 1.2, "A6: jagtens ur løber, mens notesbogen er åben (" + (t0 - t1).toFixed(2) + " s på 1,5 s)");
    while ((await st(page)).ov) await okModal(page);
    await page.evaluate(() => { window.__rv.tilPerson("K2-B0"); window.__rv.saetJagtTid(20); }); await page.waitForTimeout(150); await page.keyboard.press("e"); await page.waitForTimeout(80);
    const s = await st(page), tid = await page.evaluate(() => window.__rv.jagt && window.__rv.jagt.tid);
    ok(!s.ov && tid > 15 && tid <= 20, "A5: tal med Bilal midt i jagten: intet quest-kort, uret nulstilles ikke (" + (tid || 0).toFixed(1) + " s)");
    await page.evaluate(() => window.__rv.frysBeboere(false));
    /* A7: smedjen står ikke lige over låsen i Studiet, og skilte bag prompt-knappen løftes */
    const sp = await page.evaluate(() => { const r = window.__rv, L = r.WD.slots.find(s => s.vi === 4 && s.ch === "L"), p = r.SMEDPOS[4]; return {dx: L.x - p[0], dy: L.y - p[1]}; });
    ok(!(Math.abs(sp.dx) <= 3 && sp.dy >= 2 && sp.dy <= 8), "A7: Sætningssmeden i Studiet står ikke lige over Den røde lampe (dx " + sp.dx + ", dy " + sp.dy + ")");
    /* A11: trykfejl – 0 mønter efter 2. forsøg */
    let tf = null;
    for (let n = 0; n < 6 && !tf; n++) {
      await page.evaluate(() => window.__rv.trykfejl(0)); await page.waitForTimeout(40);
      const fac = await page.evaluate(() => window.__rv.tfFacit()), knapper = await page.$$eval("#tf button", b => b.map(x => x.textContent));
      if (knapper.length >= 3) tf = {fac, knapper}; else await page.evaluate(() => document.getElementById("ov").hidden = true);
    }
    if (!tf) ok(false, "trykfejl-jagt med mindst 3 kort"); else {
      const c = await page.evaluate(() => window.__rv.SV.coins), forkerte = tf.knapper.map((x, i) => [x, i]).filter(([x]) => x !== tf.fac).map(([, i]) => i);
      for (const i of forkerte.slice(0, 2)) { await page.click("#tf button[data-i='" + i + "']"); await page.waitForTimeout(20); }
      await page.click("#tf button[data-i='" + tf.knapper.indexOf(tf.fac) + "']"); await page.waitForTimeout(40);
      ok((await page.evaluate(() => window.__rv.SV.coins)) === c && (await page.$eval("#tfOut", e => e.innerText)).includes("Ingen mønter"), "A11: trykfejl fundet i 3. forsøg: 0 mønter");
    }
    if (await page.$("#tfBy")) await page.click("#tfBy"); await page.waitForTimeout(40);
    await page.close();
  }
  { /* A7: verden.js løfter et navneskilt, der ligger bag prompt-knappen */
    const V = require(path.join(HER, "verden.js")), WD = V.lav(), tekster = [];
    const ctx = new Proxy({}, {get: (o, k) => k === "measureText" ? () => ({width: 60}) : k === "fillText" ? (t, x, y) => tekster.push({t, x, y, tr: o._tr || [0, 0]}) : k === "translate" ? (x, y) => { const t = o._tr || [0, 0]; o._tr = [t[0] + x, t[1] + y]; } : k === "save" ? () => { (o._st = o._st || []).push(o._tr || [0, 0]); } : k === "restore" ? () => { o._tr = (o._st || []).pop() || [0, 0]; } : k === "createRadialGradient" ? () => ({addColorStop() {}}) : k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; }});
    const T = 40, w = 800, h = 600, cam = {x: 20, y: 12};
    /* et skilt lige under midten: skærm-y = h/2 + (y + 1 - cam.y) * T + .12T */
    const o = {x: 19, y: 17, vi: 0, label: "Testskiltet", skilt: true}, sy = h / 2 + (o.y + 1 - cam.y) * T + T * .12;
    const prompt = {x: w / 2 - 120, y: sy - 20, w: 240, h: 48};
    const kør = pr => { tekster.length = 0; ctx._tr = [0, 0]; ctx._st = []; V.tegn(ctx, WD, {cam, T, w, h, t: 0, aabent: [1, 1, 1, 1, 1], synlig: [1, 1, 1, 1, 1], objs: [o], spiller: {x: 20, y: 12}, maal: null, naer: null, prompt: pr}); const f = tekster.find(x => x.t === "Testskiltet"); return f && f.y + f.tr[1]; };
    const uden = kør(null), med = kør(prompt);
    ok(Math.abs(uden - sy) < 2 && med < prompt.y, "A7: skiltet bag prompt-knappen tegnes over knappen (" + Math.round(uden) + " → " + Math.round(med) + " px, knap fra " + prompt.y + ")");
  }

  console.log("Konsolfejl");
  ok(errors.length === 0, "ingen konsolfejl" + (errors.length ? ":\n    " + errors.slice(0, 8).join("\n    ") : ""));
  await browser.close();
  console.log("\n" + (fails ? fails + " FEJL, " : "") + passes + " ok");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
