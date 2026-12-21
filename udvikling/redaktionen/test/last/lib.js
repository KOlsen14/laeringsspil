/* Hjælpere: lærer- og elevhandlinger gennem den RIGTIGE brugerflade (klik) eller elevsidens egne funktioner. */
const {sleep} = require("./harness");
const BASE = "http://localhost:8765/redaktionen/holdkamp/";

async function vent(page, fn, arg, ms = 15000, hvad = "") {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await page.evaluate(fn, arg)) return true; } catch (e) {} await sleep(150); }
  throw new Error("timeout: " + (hvad || fn.toString().slice(0, 120)));
}
async function laererLogin(host) {
  await vent(host, () => !document.getElementById("sLogin").hidden || !document.getElementById("sOpret").hidden, null, 10000, "login/opret");
  if (!(await host.isVisible("#sOpret"))) {
    await host.fill("#em", "kim@skole.dk"); await host.fill("#pw", "hemmelig"); await host.click("#fLogin button[type=submit]");
  }
  await host.waitForSelector("#sOpret:not([hidden])");
  await vent(host, () => document.querySelectorAll("#cls option").length >= 1 && document.getElementById("cls").value, null, 5000, "klasser");
  await host.selectOption("#cls", "c8a");
  await host.click("#bOpret");
  await host.waitForSelector("#sKamp:not([hidden])");
  /* opfølgning runde 2 (B7): koden på tavlen er 5 cifre + 3 tegn ("52709-K3F"); eleverne taster det hele */
  await vent(host, () => /^\d{5}$/.test(document.getElementById("kode").textContent) && /^-[A-Z2-9]{3}$/.test(document.getElementById("kodeFp").textContent), null, 5000, "kode");
  return (await host.textContent("#kode")) + (await host.textContent("#kodeFp"));
}
async function elevJoin(p, navn, kode) {
  await p.fill("#jk", kode);
  if (await p.isVisible("#jn")) await p.fill("#jn", navn);
  await p.click("#fJoin button[type=submit]");
}
async function elevLogin(p) {
  await p.click("#loginBox summary"); await p.fill("#lc", "4321"); await p.fill("#la", "Lotte"); await p.fill("#lp", "1111");
  await p.click("#fLogin button[type=submit]"); await p.waitForSelector("#loggetInd:not([hidden])");
}
/* facit fra værtens egen model (oraklet) */
const facit = (host, id, sys) => host.evaluate(([id, sys]) => { const m = model(id); return m ? {ans: M.facit(m, sys), type: m.type, strict: !!m.strict, words: m.words.length} : null; }, [id, sys]);
const H = host => host.evaluate(() => JSON.parse(JSON.stringify(H)));

/* svar gennem brugerfladen: klik i mellemrum/ord, vælg i menuen, vælg system, tryk Aflever */
async function uiSvar(p, kind, ans, sys, dn) {
  await p.click(kind === "opg" ? "#tEgne" : "#tMission");
  const key = await p.evaluate(([kind, dn]) => kind === "opg" ? T.opg && T.opg.key : (Object.values(T.dele).find(t => t.info && t.info.dn === dn && t.m) || {}).key, [kind, dn]);
  if (!key) throw new Error("ingen opgave " + kind + " " + dn);
  const card = `[data-t="${key}"]`;
  const type = await p.evaluate(k => (T.opg && T.opg.key === k ? T.opg : T.dele[k]).m.type, key);
  if (sys === 0 || sys === 1) await p.click(`${card} [data-sys="${sys}"]`);
  for (let i = 0; i < ans.length; i++) {
    if (!ans[i]) continue;
    if (type === "stort") await p.click(`${card} .wb[data-w="${i}"]`);
    else if (type === "afsnit") await p.click(`${card} .gap.c[data-g="${i}"]`);
    else {
      await p.click(`${card} .gap.c[data-g="${i}"]`);
      if (!(await p.$("#menu"))) { module.exports.hoverHop = (module.exports.hoverHop || 0) + 1; await p.$eval(`${card} .gap.c[data-g="${i}"]`, el => el.click()); }
      await p.click(`#menu button[data-v="${ans[i]}"]`, {timeout: 5000});
    }
  }
  await p.click(`${card} [data-afl]`);
}
/* hurtigt svar via elevsidens egne funktioner (samme kodevej som knappen Aflever) */
async function svar(p, kind, ans, sys, dn) {
  return p.evaluate(([kind, ans, sys, dn]) => {
    const t = kind === "opg" ? T.opg : Object.values(T.dele).find(x => x.info && x.info.dn === dn && x.m);
    if (!t || (t.phase !== "work" && t.phase !== "fix")) return false;
    t.ans = ans.slice(); t.sys = sys; aflever(t, kind); return true;
  }, [kind, ans, sys, dn]);
}
const P = p => p.evaluate(() => D.P ? JSON.parse(JSON.stringify(D.P)) : null);
const ST = p => p.evaluate(() => D.st ? JSON.parse(JSON.stringify(D.st)) : null);
const mitId = p => p.evaluate(() => D.id);
async function idle(p) { return vent(p, () => !D.aktiv && !D.kø.length, null, 15000, "elevens kø tom"); }
/* spol alle siders ur frem i trin (så ping-hjerteslag når frem, og ingen falsk frakobling) */
async function spol(pages, ms, trin = 8000) {
  for (let t = 0; t < ms; t += trin) { const d = Math.min(trin, ms - t); await Promise.all(pages.filter(p => !p.isClosed()).map(p => p.clock.fastForward(d).catch(() => {}))); await sleep(700); }
}
module.exports = {BASE, vent, laererLogin, elevJoin, elevLogin, facit, H, uiSvar, svar, P, ST, mitId, idle, spol};
