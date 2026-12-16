/* v1-TEST (banekortet). Skabelonen er nu v2 (byen Havnstrup) – brug test/test_v2.js. Denne fil passer kun til v1-skabelonen i git (commit 32cb55f).
   Playwright-test af Tekstværkstedet (elevspil + lærerside) mod mock-Supabase.
   Kør fra udvikling/redaktionen:  node test/test_redaktionen.js
   Bygger først spillet (build.py) og kører unit-testen af motoren. */
const {chromium} = require("playwright");
const path = require("path"), fs = require("fs"), {execSync} = require("child_process");
const HER = path.join(__dirname, ".."), ROOT = path.join(HER, "..", "..");
const PROD = path.join(ROOT, "redaktionen", "index.html"), GAME = path.join(HER, "test", "index_test.html"), TEACH = path.join(ROOT, "redaktionen", "laerer.html");
const MOCK = fs.readFileSync(path.join(__dirname, "mock_supabase.js"), "utf8");

let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) { passes++; console.log("  ✓ " + msg); } else { fails++; console.log("  ✗ FEJL: " + msg); } };

console.log("Byg + unit-test");
execSync("python3 build.py && python3 build.py --test", {cwd: HER, stdio: "inherit"});
try { execSync("node test/test_motor.js", {cwd: HER, stdio: "inherit"}); ok(true, "unit-test af motor og tekstretter"); } catch (e) { ok(false, "unit-test af motor og tekstretter"); }
for (const f of [PROD, GAME, TEACH, path.join(ROOT, "index.html")]) { try { execSync("bash " + path.join(ROOT, "udvikling/stavejagten/chkjs.sh") + " " + f); ok(true, "chkjs " + path.relative(ROOT, f)); } catch (e) { ok(false, "chkjs " + f); } }

/* kildeteksten må ikke afsløre facit */
{ const src = fs.readFileSync(PROD, "utf8"); ok(!src.includes("Banen er oversvømmet") && !src.includes('"facit"'), "facit står ikke i sidens kildetekst");
  ok(!src.includes("__rv") && !src.includes("test=1") && !src.includes("/*TEST*/"), "elevversionen har ingen testkrog (window.__rv, ?test=1)"); }

const errors = [];
async function newPage(browser, url, seed) {
  const ctx = await browser.newContext();
  if (seed) await ctx.addInitScript(sd => { window.__mockSeed = sd; }, seed);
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
  return {ov, md: ov ? $("md").innerText : "", sec: ["sLogin", "sMap", "sPlay", "sWrite", "sEnd", "sShop"].find(id => !$(id).hidden), phase: r && r.T && r.T.phase, type: r && r.T && r.T.o.type, pos: r && r.R && r.R.pos, bane: r && r.R && r.R.b, spor: !!(r && r.T && r.T.s.isSpor)};
});
const clickText = (page, sel, txt) => page.evaluate(([s, t]) => { const b = [...document.querySelectorAll(s)].find(x => x.textContent === t && !x.disabled); if (b) b.click(); return !!b; }, [sel, txt]);
const stats = {quests: new Set(), sporQ: 0, hint: 0, laas: 0, texts: 0};

async function handleModal(page, s) {
  if (s.md.includes("Quest: Deadline")) { stats.quests.add("deadline"); return page.click("#md [data-ok]"); }
  if (s.md.includes("Quest: Scoop")) { stats.quests.add("scoop"); return page.click("#scH"); }
  if (s.md.includes("Trykfejl-jagt")) {
    stats.quests.add("trykfejl");
    for (let i = 0; i < 3; i++) { if (await page.$("#tfGo")) break; await page.evaluate(i => { const b = document.querySelectorAll("#tf .choice")[i]; if (b && !b.disabled) b.click(); }, i); await page.waitForTimeout(30); }
    return page.click("#tfGo");
  }
  if (await page.$("#sq")) {
    const q = await page.evaluate(() => window.__rv.T.o.spoergsmaal);
    const wrong = q.svar.find(x => x !== q.facit);
    await clickText(page, "#sq .choice", wrong); await page.waitForTimeout(30);
    const hint = await page.$eval("#sqOut", e => e.innerText); if (hint.includes("💡")) stats.hint++;
    await clickText(page, "#sq .choice", q.facit); stats.sporQ++;
    return page.click("#sqGo");
  }
  if (await page.$("#lqF")) {
    const L = await page.evaluate(() => { const r = window.__rv; const k = r.H.kapitler.find(k => document.getElementById("md").innerText.includes(k.titel)); return k.laas; });
    ok(!(await page.$("#lq .choice")), "låsen er et kodefelt (ingen valgmuligheder)");
    ok((await page.$eval("#md", e => e.innerText)).length > 300, "låsen viser hele spor-teksterne");
    for (const g of ["forkert", "gæt"]) { await page.fill("#lqIn", g); await page.click("#lqF button"); await page.waitForTimeout(20); }
    ok((await page.$eval("#lqOut", e => e.innerText)).includes("💡"), "låsen: hint efter 2 forkerte koder, ny chance");
    const k = (L.kode && L.kode[0]) || L.facit, typo = k.toUpperCase().slice(0, -1) + (k.length >= 4 ? "X" : k.slice(-1).toUpperCase());
    await page.fill("#lqIn", typo); await page.click("#lqF button"); stats.laas++;
    ok(!!(await page.$("#lqGo")), "låsen tåler store bogstaver og én tastefejl (" + typo + ")");
    return page.click("#lqGo");
  }
  return page.click("#md [data-ok]");
}
/* spil en hel bane; custom(page, idx) kan overtage en tekst og returnere true */
async function runBane(page, custom) {
  let idx = 0;
  for (let g = 0; g < 200; g++) {
    const s = await st(page);
    if (s.ov) { await handleModal(page, s); await page.waitForTimeout(40); continue; }
    if (s.sec === "sWrite" || s.sec === "sEnd" || s.sec === "sMap") return s.sec;
    if (s.sec === "sPlay" && s.phase === "work") {
      stats.texts++;
      const c = custom && await custom(page, idx++, s); if (c === "stop") return "stop"; if (c) continue;
      if (s.type === "vaelg") { await page.evaluate(() => document.querySelectorAll("#vc .choice")[window.__rv.vaelgFacit()].click()); }
      else { await page.evaluate(() => { window.__rv.sys(1); window.__rv.set(window.__rv.facit(1)); }); await page.click("#bAfl"); }
      await page.waitForTimeout(20); continue;
    }
    if (s.sec === "sPlay" && s.phase === "done") { await page.click("#bNext"); await page.waitForTimeout(30); continue; }
    await page.waitForTimeout(60);
  }
  return "timeout";
}
async function write(page, txt) {
  await page.fill("#wText", txt);
  await page.click("#wCheck");
  for (let i = 0; i < 20; i++) { const b = await page.$("#wOut button[data-ok]"); if (!b) break; await b.click(); }
  await page.click("#wSave");
}
const TXT6 = "Vi spillede kamp mod Bøgely i lørdags. Det regnede hele tiden, men vi gav ikke op. Asta scorede to mål.\n\nBagefter fik vi is. Træneren var glad, og vi sang i bussen. Næste kamp er på søndag.";

(async () => {
  const browser = await chromium.launch();

  console.log("Gæst: R1 (DOM-klik, lås, ret til), Din tur, stjerner, R2 + kapitlets lås, R3 låst op");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8");
    let s = await st(page); ok(s.ov && s.md.includes("Skyggen"), "intro-skærm om Skyggen");
    await page.click("#md [data-ok]");
    ok(await page.$eval('button[data-i="1"]', b => b.disabled), "R2 er låst fra start");
    await page.click('button[data-i="0"]');
    s = await st(page); ok(s.md.includes("Kapitel 1"), "kapitelintro for verden 1"); await page.click("#md [data-ok]");
    s = await st(page); ok(s.md.includes("Hvorfor-kort"), "hvorfor-kort før første tekst"); await page.click("#md [data-ok]");
    let first = true;
    const r = await runBane(page, async (pg, i, s2) => {
      if (!first || s2.type !== "klik") return false;
      first = false;
      /* anti-snyd: ingen fjernede tegn i DOM */
      const dom = await pg.$eval("#txt", e => e.textContent);
      ok(!/[.?!]/.test(dom), "R1: ingen . ? ! i DOM før aflevering");
      const html = await pg.$eval("#area", e => e.innerHTML);
      ok(!/data-(req|facit|ok)/.test(html), "R1: ingen facit-attributter i DOM");
      ok(await pg.$eval("#bAfl", b => b.disabled), "låsen: Aflever er låst før arbejdet");
      const f = await pg.evaluate(() => window.__rv.facit(1));
      const need = f.map((x, k) => x ? k : -1).filter(k => k >= 0);
      ok(await pg.$eval('.gap[data-g="0"]', b => b.textContent === ""), "mellemrum er tomme fra start");
      /* menu i R1: intet, punktum, ?, ! (ikke komma) */
      await pg.click('.gap[data-g="' + need[0] + '"]');
      const menu = await pg.$$eval("#menu button", bs => bs.map(b => b.textContent));
      ok(JSON.stringify(menu) === JSON.stringify(["intet", "punktum", "?", "!"]), "R1-menu: intet/punktum/?/! – " + menu.join(","));
      await pg.keyboard.press("Escape");
      /* sæt alle undtagen det første påkrævede via rigtige klik */
      for (const k of need.slice(1)) { await pg.click('.gap[data-g="' + k + '"]'); await pg.click('#menu button[data-v="' + f[k] + '"]'); }
      const cap = await pg.$eval("#txt", e => e.textContent);
      ok(/\. \p{Lu}/u.test(cap) || need.length < 3, "stort bogstav sættes automatisk efter punktum");
      ok(!(await pg.$eval("#bAfl", b => b.disabled)), "låsen åbner ved ≥60 % af tegnene (" + (need.length - 1) + "/" + need.length + ")");
      await pg.click("#bAfl");
      ok(await pg.$$eval(".gap.st-bad", x => x.length) === 1 && (await pg.$eval("#fb", e => e.innerText)).includes("Næsten"), "feedback: ét rødt mellemrum, venlig tone");
      const li = await pg.$$eval("#fb li", x => x.map(e => e.textContent));
      ok(await pg.$eval(".gap.st-bad", g => g.textContent === "") && li.every(t => ["Her mangler et tegn.", "Her skal der ikke stå noget.", "Her skal der stå et andet tegn."].includes(t)), "feedback viser ikke løsningen (" + li.join(" | ") + ")");
      /* ret til: forkert igen → det rigtige vises i menuen */
      await pg.click("#bFix"); await pg.waitForTimeout(30);
      await pg.click('.gap[data-g="' + need[0] + '"]');
      const rt = await pg.$eval("#menu", m => (m.querySelector("button.rt") || {}).dataset);
      ok(rt && rt.v === f[need[0]], "anden fejl samme sted: det rigtige tegn markeres i menuen");
      await pg.click("#menu button.rt"); await pg.click("#bFix");
      ok(!!(await pg.$("#bNext")) && (await pg.$eval("#fb", e => e.innerText)).includes("Rettet"), "ret til: teksten går i tryk efter rettelse");
      ok(await pg.evaluate(() => window.__rv.R.right) === 0 && await pg.evaluate(() => window.__rv.R.done) === 1, "rettet tekst tæller ikke som rigtig (kun første forsøg)");
      await pg.click("#bNext");
      return true;
    });
    ok(r === "sWrite", "Din tur efter banens tekster");
    await page.fill("#wText", "For kort.");
    await page.click("#wCheck");
    ok((await page.$eval("#wErr", e => e.textContent)).includes("mindst"), "Din tur: for kort tekst afvises venligt");
    await page.fill("#wText", "Boldmaskinen er ny, vi trænede længe med den. den skyder hårdt");
    await page.click("#wCheck");
    ok((await page.$eval("#wErr", e => e.textContent)).includes("mindst 2 sætninger"), "Din tur: for få sætninger afvises");
    await page.fill("#wText", "boldmaskinen er ny, vi trænede længe med den. Den skyder hårdt og langt.");
    await page.click("#wCheck");
    const marks = await page.$$eval("#wOut .mk", x => x.length);
    ok(marks === 2, "tekstretteren spørger om komma og markerer lille begyndelsesbogstav (" + marks + ")");
    ok(await page.$$eval("#wOut button[data-ok]", x => x.length) === 1, "sikker fejl (lille første bogstav) kan ikke afvises med 'Det er rigtigt'");
    ok(!(await page.$eval("#wOut", e => e.innerText)).match(/så skal der/i), "tekstretteren stiller neutrale spørgsmål");
    await page.click("#wOut button[data-ok]");
    ok(await page.$eval("#wSave", b => b.disabled), "Gem er låst, til den sikre fejl er rettet");
    await page.fill("#wText", "Boldmaskinen er ny, vi trænede længe med den. Den skyder hårdt og langt.");
    await page.click("#wCheck");
    ok(await page.$$eval("#wOut .mk", x => x.length) === 1 && !(await page.$eval("#wSave", b => b.disabled)), "efter rettelse er kun kommaspørgsmålet tilbage (afvist)");
    const c0 = await page.evaluate(() => window.__rv.SV.coins);
    await page.click("#wSave");
    ok(await page.evaluate(() => window.__rv.SV.coins) - c0 === 5, "Din tur: 5 mønter (ingen bonus for at rette en sikker fejl – ingen møntfarm)");
    s = await st(page); ok(s.sec === "sEnd", "resultatskærm");
    const stars = await page.$eval("#eStars", e => (e.textContent.match(/★/g) || []).length);
    const right = await page.evaluate(() => window.__rv.SV.stars.R1);
    ok(stars === 2 && right === 2, "7 af 8 rigtige = 2 stjerner (" + stars + ")");
    ok(!(await page.$eval("#eNext", b => b.hidden)), "næste bane er låst op");
    await page.click("#eNext");
    const r2 = await runBane(page);
    ok(r2 === "sWrite" && await page.evaluate(() => window.__rv.R.b) === "R2", "R2 spillet");
    ok((await page.$eval("#wTitle", e => e.textContent)) === "Verdensopgave", "anden bane i verdenen slutter med verdensopgave");
    await write(page, TXT6);
    ok(await page.$eval("#eNext", b => b.textContent.includes("lås")), "efter verdens anden bane: kapitlets lås");
    await page.click("#eNext");
    const r3 = await runBane(page, async (pg, i, s3) => { if (s3.bane === "R3") { return "stop"; } return false; });
    ok(stats.laas === 1, "låsen løst");
    ok(await page.evaluate(() => window.__rv.R && window.__rv.R.b) === "R3", "R3 (verden 2) startet efter låsen");
    ok(stats.sporQ >= 2 && stats.hint >= 2, "spor-spørgsmål med hint ved fejl (" + stats.sporQ + ")");
    const nb = await page.evaluate(() => Object.keys(window.__rv.SV.story.spor).length);
    ok(nb >= 4, "notesbogen har " + nb + " spor");
    await page.evaluate(() => { document.getElementById("ov").hidden = true; });
    await page.click("#bNote");
    ok((await page.$eval("#md", e => e.innerText)).includes("notesbog"), "notesbogen kan åbnes når som helst");
    await page.close();
  }

  console.log("Gæst: R4 med og uden startkomma, blandet = forkert");
  {
    const page = await newPage(browser, GAME + "?test=1&alle=1&dintur=fra");
    await page.click("#g7"); await page.click("#md [data-ok]");
    await page.click('button[data-i="3"]');
    let mixed = 0, sys = 0;
    const r = await runBane(page, async (pg, i, s) => {
      if (s.type !== "klik" || s.bane !== "R4") return false;
      if (s.spor) { await pg.evaluate(() => { window.__rv.sys(1); window.__rv.set(window.__rv.facit(1)); }); await pg.click("#bAfl"); return true; }
      if (!sys && !mixed) {
        await pg.evaluate(() => window.__rv.set(window.__rv.facit(1)));
        ok(await pg.$eval("#bAfl", b => b.disabled) && (await pg.$eval("#lockTxt", e => e.textContent)).includes("system"), "R4: Aflever låst, før systemet er valgt");
      }
      const m = await pg.evaluate(() => window.__rv.T.m.gaps.filter(g => g.opt).length);
      if (m >= 2 && !mixed) {
        mixed++;
        await pg.evaluate(() => { window.__rv.sys(1); const T = window.__rv.T, a = window.__rv.facit(1); const k = T.m.gaps.findIndex(g => g.opt); a[k] = ""; window.__rv.set(a); });
        await pg.click("#bAfl");
        ok((await pg.$eval("#fb", e => e.innerText)).includes("Du har valgt startkomma"), "blandet startkomma = forkert ('Du har valgt startkomma')");
        ok(await pg.evaluate(() => window.__rv.T.first) === false, "blandet tæller som forkert første forsøg");
        await pg.evaluate(() => window.__rv.set(window.__rv.facit(1))); await pg.click("#bFix");
        await pg.click("#bNext"); return true;
      }
      await pg.evaluate(k => { window.__rv.sys(k % 2); window.__rv.set(window.__rv.facit(k % 2)); }, sys);
      await pg.click("#bAfl");
      ok(await pg.evaluate(() => window.__rv.T.first) === true, "R4 " + (sys % 2 ? "med" : "uden") + " startkomma = rigtigt");
      sys++; await pg.click("#bNext"); return true;
    });
    ok(r === "sEnd" && mixed === 1 && sys >= 3, "R4-banen gennemført (" + sys + " konsekvente tekster)");
    ok(await page.$eval("#eStars", e => (e.textContent.match(/★/g) || []).length) === 2, "R4: 7 af 8 = 2 stjerner");
    await page.close();
  }

  console.log("Gæst: R7, R8 og vælg-bane (R6)");
  for (const [i, b, q] of [[6, "R7", "deadline"], [7, "R8", "scoop"], [5, "R6", "trykfejl"], [9, "R10", "scoop"]]) {
    const page = await newPage(browser, GAME + "?test=1&alle=1&dintur=fra&quest=" + q);
    await page.click("#g8"); await page.click("#md [data-ok]");
    await page.click('button[data-i="' + i + '"]');
    let chk = false, wrong = false;
    const r = await runBane(page, async (pg, k, s) => {
      if (s.bane !== b || s.spor) return false;
      if (b === "R7" && !chk) {
        chk = true;
        const dom = await pg.$eval("#txt", e => e.textContent);
        ok(!/\p{Lu}/u.test(dom), "R7: alle ord vises med lille");
        ok(await pg.$eval("#bAfl", x => x.disabled), "R7: låst før klik");
        const f = await pg.evaluate(() => window.__rv.facit());
        for (let w = 0; w < f.length; w++) if (f[w]) await pg.click('.wb[data-w="' + w + '"]');
        ok((await pg.$eval("#txt", e => e.textContent)).match(/\p{Lu}/u), "R7: klik giver stort bogstav");
        await pg.click("#bAfl"); ok(await pg.evaluate(() => window.__rv.T.first), "R7: rigtigt"); await pg.click("#bNext"); return true;
      }
      if (b === "R8" && !chk) {
        chk = true;
        ok(!(await pg.$eval("#txt", e => e.textContent)).includes("¶"), "R8: ingen ¶ i DOM");
        ok(await pg.$eval("#bAfl", x => x.disabled), "R8: låst uden afsnit");
        const f = await pg.evaluate(() => window.__rv.facit());
        for (let w = 0; w < f.length; w++) if (f[w]) await pg.click('.gap[data-g="' + w + '"]');
        ok(await pg.$$eval("#txt .par", x => x.length) >= 1, "R8: afsnit vises som linjeskift");
        await pg.click("#bAfl"); ok(await pg.evaluate(() => window.__rv.T.first), "R8: rigtigt"); await pg.click("#bNext"); return true;
      }
      if (b === "R6" && !wrong && s.type === "vaelg") {
        wrong = true;
        ok(await pg.$$eval("#vc .choice", x => x.length) === 3, "vælg: tre kort");
        const fi = await pg.evaluate(() => window.__rv.vaelgFacit());
        const w2 = [0, 1, 2].filter(x => x !== fi);
        await pg.evaluate(x => document.querySelectorAll("#vc .choice")[x].click(), w2[0]);
        await pg.evaluate(x => document.querySelectorAll("#vc .choice")[x].click(), w2[1]);
        ok(await pg.$$eval("#vc .choice.show", x => x.length) === 1, "vælg: efter to fejl vises det rigtige");
        await pg.evaluate(x => document.querySelectorAll("#vc .choice")[x].click(), fi);
        await pg.click("#bNext"); return true;
      }
      return false;
    });
    const n = await page.evaluate(() => window.__rv.SV.stars);
    ok(r === "sEnd" && (n[b] || 0) >= 2, b + ": banen gennemført med stjerner (" + JSON.stringify(n[b]) + ")");
    if (b === "R10") ok(!(await page.$eval("#eNext", x => x.hidden)) && (await page.$eval("#eNext", x => x.textContent)).includes("lås"), "efter bane 10: knappen til finalelåsen er synlig");
    await page.close();
  }
  ok(stats.quests.size === 3, "alle tre quests mødt (" + [...stats.quests].join(", ") + ")");

  console.log("Logget ind (eget Supabase-projekt): svar logges, Din tur gemmes");
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.fill("#lc", "482913"); await page.fill("#la", "Lynræv-17"); await page.fill("#lp", "0000"); await page.click("#fLogin button");
    await page.waitForFunction(() => document.getElementById("le").textContent.includes("Forkert"));
    ok(true, "forkert kode giver fejlbesked");
    await page.fill("#lp", "1234"); await page.click("#fLogin button");
    await page.waitForFunction(() => !document.getElementById("ov").hidden);
    await page.click("#md [data-ok]");
    ok((await page.$eval("#who", e => e.textContent)) === "Lynræv-17", "logget ind som kaldenavn");
    await page.click('button[data-i="0"]');
    const r = await runBane(page);
    await write(page, "Boldmaskinen er ny. Vi trænede længe med den i går.");
    await page.waitForTimeout(400);
    const calls = await page.evaluate(() => window.__mock.calls);
    const ra = calls.filter(c => c[0] === "record_answer");
    ok(ra.length === 8 && ra.every(c => !("p_spil" in c[1]) && /^R1-/.test(c[1].p_qid) && c[1].p_bane === "R1"), "8 svar logget uden p_spil (" + ra.length + ")");
    ok(ra.every(c => c[1].p_context), "delreglen sendes som p_context");
    const gt = calls.filter(c => c[0] === "rv_gem_tekst");
    ok(gt.length === 1 && gt[0][1].p_bane === "R1" && Array.isArray(gt[0][1].p_markeringer), "Din tur gemt med rv_gem_tekst");
    ok((await page.evaluate(() => window.__mock.sigErr)).length === 0, "ingen ukendte/manglende parametre");
    ok(r === "sWrite", "logget ind: hel bane");
    await page.waitForTimeout(1200);
    const fr = await page.evaluate(() => window.__mock.fremskridt);
    ok(fr && fr.stars && fr.stars.R1 >= 1 && !("seen" in fr), "fremskridt gemt på serveren efter banen (rv_gem_fremskridt)");
    await page.close();
    /* "anden computer": ny browser, tom localStorage, samme elev */
    const p2 = await newPage(browser, GAME + "?test=1", {fremskridt: fr});
    await p2.fill("#lc", "482913"); await p2.fill("#la", "Lynræv-17"); await p2.fill("#lp", "1234"); await p2.click("#fLogin button");
    await p2.waitForFunction(() => !document.getElementById("sMap").hidden);
    ok(await p2.evaluate(() => window.__rv.SV.stars.R1) === fr.stars.R1 && !(await p2.$eval('button[data-i="1"]', b => b.disabled)), "anden computer: stjernerne er hentet, og bane 2 er åben");
    ok(await p2.evaluate(() => window.__rv.SV.coins) === fr.coins, "anden computer: mønterne følger med");
    /* fletning: lokalt fremskridt med flere stjerner i en anden bane bevares */
    await p2.evaluate(() => { const S = window.__rv.SV; S.stars.R2 = 3; localStorage.setItem("rv-Lynræv-17", JSON.stringify(S)); });
    await p2.click("#bOut");
    await p2.fill("#lp", "1234"); await p2.click("#fLogin button"); await p2.waitForFunction(() => !document.getElementById("sMap").hidden);
    ok(await p2.evaluate(() => window.__rv.SV.stars.R2) === 3 && await p2.evaluate(() => window.__rv.SV.stars.R1) === fr.stars.R1, "fletning: flest stjerner pr. bane fra lokal og server");
    ok((await p2.evaluate(() => window.__mock.sigErr)).length === 0, "fremskridt: ingen ukendte parametre");
    await p2.close();
  }

  console.log("Lærerside: opsamling og tekster");
  {
    const page = await newPage(browser, TEACH);
    await page.waitForSelector("#vClass[data-klar]");
    const rep = await page.$eval("#rep", e => e.innerText);
    ok(rep.includes("Arbejd videre med") && rep.includes("Startkomma"), "fokusområder (R4 Startkomma er svagest)");
    ok(rep.includes("Klassens styrker") && rep.includes("Store bogstaver"), "styrker");
    ok(rep.includes("Hold til Grammatip"), "hold til Grammatip");
    ok(rep.includes("Elevprofiler") && rep.includes("Lynræv-17"), "elevprofiler");
    ok(["R1", "R5", "R9", "R10"].every(b => rep.includes(b + " ·")), "alle baner R1–R10 i tabellen");
    const html = await page.content();
    ok(!html.includes("stavejagten/laerer") && !html.includes("atgbqpsfecvdxnnbkjlr"), "lærersiden er selvstændig (intet link til Stavejagten, ikke dens database)");
    ok(rep.includes("startkomma-at"), "flest fejl i: delregel fra p_context");
    const tt = await page.$eval("#tTxt", e => e.innerText);
    ok(tt.includes("Boldmaskinen er sej") && tt.includes("det er rigtigt"), "elevernes egne tekster vises");
    ok(await page.$$eval("#tTxt mark", x => x.length) === 1, "markering eleven sagde var rigtig er gul");
    await page.evaluate(() => localStorage.setItem("tekstvaerkstedet-navne-c1", JSON.stringify({"Stormugle-42": "Testnavn Anna"})));
    await page.selectOption("#tBane", "R1");
    await page.reload(); await page.waitForSelector("#vClass[data-klar]");
    ok((await page.$eval("#rep", e => e.innerText)).includes("Testnavn Anna") && (await page.$eval("#tTxt", e => e.innerText)).includes("Testnavn Anna"), "rigtige navne fra lærerens localStorage");
    const dl = page.waitForEvent("download"); await page.click("#bCsv"); const d = await dl;
    ok(/tekstvaerkstedet-opsamling/.test(d.suggestedFilename()), "CSV kan hentes");
    await page.selectOption("#cls", "c2"); await page.waitForSelector("#vClass[data-klar]");
    ok((await page.$eval("#jcode", e => e.textContent)) === "111222", "klasseskift viser den nye klasse");
    ok((await page.$eval("#rep", e => e.innerText)).includes("ingen svar"), "anden klasse uden svar");
    /* klasser og elever administreres her */
    await page.fill("#cname", "7.C"); await page.selectOption("#ctrin", "7"); await page.click("#fNew button");
    await page.waitForFunction(() => document.getElementById("cls").selectedOptions[0].textContent.includes("7.C")); await page.waitForSelector("#vClass[data-klar]");
    const code = await page.$eval("#jcode", e => e.textContent);
    ok(/^\d{6}$/.test(code), "ny klasse (navn + klassetrin) oprettet med klassekode " + code);
    await page.click("#bTavle");
    ok((await page.$eval("#tavle", e => e.innerText)).includes(code), "klassekoden vises stort til tavlen");
    await page.click("#tavle");
    await page.fill("#ngen", "3"); await page.click("#fGen button");
    await page.waitForFunction(() => document.querySelectorAll("#tGen tr").length === 4);
    ok(await page.$$eval("#tGen tr", x => x.length) === 4 && (await page.$eval("#tGen", e => e.innerText)).match(/\b\d{4}\b/), "3 kaldenavne med 4-cifrede koder");
    await page.fill('#tGen input[data-i="0"]', "Rigtig Rasmus");
    await page.click("#saveGen"); await page.waitForFunction(() => document.getElementById("gerr").textContent.includes("gemt"));
    await page.waitForSelector("#vClass[data-klar]");
    ok(await page.$$eval("#tStu button[data-del]", x => x.length) === 3, "eleverne er gemt på serveren");
    ok((await page.$eval("#tStu", e => e.innerHTML)).includes("Rigtig Rasmus"), "rigtigt navn vises fra localStorage");
    const calls = await page.evaluate(() => window.__mock.calls.map(c => c[0]));
    ok(calls.includes("create_class") && calls.includes("teacher_add_students"), "create_class og teacher_add_students kaldt");
    ok(!JSON.stringify(await page.evaluate(() => window.__mock.calls)).includes("Rigtig Rasmus"), "rigtige navne sendes aldrig til serveren");
    await page.click("#tStu button[data-pin]");
    await page.waitForFunction(() => document.querySelector("#tStu button[data-pin]").textContent.includes("Ny kode:"));
    ok(true, "nulstil kode (teacher_reset_pin)");
    page.once("dialog", d => d.accept());
    await page.click("#tStu button[data-del]");
    await page.waitForFunction(() => document.querySelector("#vClass[data-klar]") && document.querySelectorAll("#tStu button[data-del]").length === 2, null, {timeout: 5000}).catch(() => {});
    ok(await page.$$eval("#tStu button[data-del]", x => x.length) === 2, "slet elev");
    page.once("dialog", d => d.accept("7.C"));
    await page.click("#bDelCls");
    await page.waitForFunction(() => ![...document.getElementById("cls").options].some(o => o.textContent.includes("7.C")));
    ok(true, "slet klasse (bekræftet med klassens navn)");
    ok((await page.evaluate(() => window.__mock.sigErr)).length === 0, "lærersiden: ingen ukendte parametre eller kolonner");
    await page.close();
  }

  console.log("Doven elev: skal IKKE kunne komme videre");
  {
    const page = await newPage(browser, GAME + "?test=1&quest=deadline");
    await page.click("#g7"); await page.click("#md [data-ok]");
    await page.click('button[data-i="0"]'); await page.click("#md [data-ok]"); await page.click("#md [data-ok]");
    ok(await page.$eval("#bAfl", b => b.disabled), "aflever uden at gøre noget: knappen er låst");
    await page.evaluate(() => document.getElementById("bAfl").click()); await page.waitForTimeout(50);
    ok((await st(page)).phase === "work" && await page.evaluate(() => window.__rv.R.done) === 0, "tvunget klik på låst Aflever gør intet");
    /* direkte til R4 uden at have låst op */
    ok(await page.evaluate(() => { window.__rv.openMap(); return document.querySelector('button[data-i="3"]').disabled; }), "R4 er låst uden stjerner (ingen ?alle i elevversionen)");
    const kort = await page.$eval("#worlds", e => e.innerText);
    ok(kort.includes("2. ???") && !kort.includes("Avisen") && !kort.includes("Gyserforlaget"), "låste verdener viser ??? i stedet for navnet (lås 1's svar står ikke på kortet)");
    await page.close();
  }
  {
    const page = await newPage(browser, GAME + "?test=1&alle=1");
    await page.click("#g7"); await page.click("#md [data-ok]");
    await page.click('button[data-i="3"]');
    for (let i = 0; i < 3; i++) { const s = await st(page); if (s.ov) await handleModal(page, s); }
    ok(await page.$eval("#bAfl", b => b.disabled), "R4: tom tekst kan ikke afleveres");
    await page.evaluate(() => window.__rv.sys(0));
    ok(await page.$eval("#bAfl", b => b.disabled), "R4: 'uden startkomma' + intet sat kan heller ikke afleveres");
    await page.close();
  }
  {
    const page = await newPage(browser, GAME + "?test=1");
    await page.click("#g8"); await page.click("#md [data-ok]");
    await page.click('button[data-i="0"]');
    const r = await runBane(page);
    ok(r === "sWrite", "doven elev når Din tur");
    await page.fill("#wText", "Vi kom på en 2. plads i turneringen. Kampen er lørdag den 3. juni, og billetten koster 50 kr. til alle.");
    await page.click("#wCheck");
    ok(await page.$$eval("#wOut .mk", x => x.length) === 0 && !(await page.$eval("#wSave", b => b.disabled)), "korrekt tekst med ordenstal, dato og kr. kan gemmes uden markeringer");
    await page.fill("#wText", "x"); await page.click("#wCheck");
    for (const v of ["bla bla bla bla bla bla bla bla. bla bla.", "asdf qwrt sdfg hjkl. zxcv bnm.", "hej. hej. hej. hej. hej. hej."]) {
      await page.fill("#wText", v); await page.click("#wCheck"); await page.waitForTimeout(20);
      ok((await page.$eval("#wErr", e => e.textContent)).length > 10 && !(await page.$("#wSave")) && (await st(page)).sec === "sWrite", "volapyk afvises: " + v);
    }
    await page.fill("#wText", "Klubben har fået en ny boldmaskine. Skriv 2 sætninger til opslagstavlen om den. Husk tegnet til sidst i hver sætning.");
    await page.click("#wCheck");
    ok((await page.$eval("#wErr", e => e.textContent)).includes("egne ord") && !(await page.$("#wSave")), "kopieret opgavetekst afvises");
    await page.fill("#wText", "Vi kom for sent. Bussen var kørt. Vi gik hjem.");
    await page.click("#wCheck");
    ok((await page.$eval("#wErr", e => e.textContent)).length > 10 && !(await page.$("#wSave")), "hvorfor-kortets eksempel afvises");
    const bankTxt = await page.evaluate(() => window.__rv.M.plain(window.__rv.BANK.find(o => o.id === "R1-2-01"), 1));
    await page.fill("#wText", bankTxt); await page.click("#wCheck");
    ok((await page.$eval("#wErr", e => e.textContent)).includes("egne ord") && !(await page.$("#wSave")), "kopieret banktekst afvises");
    await page.fill("#wText", "Boldmaskine. Bold. Maskine. Ny. Klub. God.");
    await page.click("#wCheck");
    ok((await page.$eval("#wErr", e => e.textContent)).includes("mindst 4 ord") && !(await page.$("#wSave")), "etordssætninger afvises");
    await page.fill("#wText", "jeg kan ikke lide boldmaskinen den er dum og grim og larmer meget");
    await page.click("#wCheck");
    ok((await st(page)).sec === "sWrite" && !(await page.$("#wSave")), "én lang sætning uden tegn kommer ikke igennem");
    /* låsen kan ikke gættes */
    await page.evaluate(() => { const S = window.__rv.SV; S.stars.R1 = 1; S.stars.R2 = 1; window.__rv.openMap(); });
    await page.click('button[data-laas="0"]');
    for (const g of ["Bageriet", "Biblioteket", "Svømmehallen", "Hallen", "Kiosken", "Skolen"]) { await page.fill("#lqIn", g); await page.click("#lqF button"); await page.waitForTimeout(15); }
    ok(!(await page.$("#lqGo")) && !(await page.evaluate(() => window.__rv.SV.story.laas[0])), "gæt på låsen åbner den ikke");
    ok((await page.$eval("#lqOut", e => e.innerText)).includes("Koden ser sådan ud"), "efter 4 forkerte: kodens første bogstav og længde (ingen sidder fast)");
    await page.click("#lqBack");
    ok(await page.$eval('button[data-i="2"]', b => b.disabled), "verden 2 forbliver låst");
    await page.close();
  }

  console.log("Elevversion og lærerside uden Supabase");
  {
    const ctx = await browser.newContext(), page = await ctx.newPage(), perr = [];
    page.on("pageerror", e => perr.push(e.message));
    await page.route(/jsdelivr|fonts\./, r => r.abort());
    await page.goto("file://" + PROD + "?test=1&alle=1");
    ok(await page.evaluate(() => typeof window.__rv === "undefined"), "elevversionen: ?test=1 giver ingen testkrog");
    ok(!fs.readFileSync(PROD, "utf8").includes("dintur="), "elevversionen: ?dintur=fra virker ikke (Din tur er altid til)");
    await page.click("#g8"); await page.click("#md [data-ok]");
    ok(await page.$eval('button[data-i="3"]', b => b.disabled), "elevversionen: ?alle=1 låser ikke op");
    await page.goto("file://" + TEACH);
    await page.waitForTimeout(200);
    ok((await page.$eval("#lerr", e => e.textContent)).includes("Ingen forbindelse"), "lærerside uden Supabase: venlig besked");
    ok(perr.length === 0, "ingen sidefejl uden Supabase" + (perr.length ? ": " + perr.join("; ") : ""));
    await ctx.close();
  }

  console.log("Konsolfejl");
  ok(errors.length === 0, "ingen konsolfejl" + (errors.length ? ":\n    " + errors.slice(0, 8).join("\n    ") : ""));
  await browser.close();
  console.log("\n" + (fails ? fails + " FEJL, " : "") + passes + " ok");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
