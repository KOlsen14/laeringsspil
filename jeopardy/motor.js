/* Jeopardy – motor: tavlebygning med vægtning, svartjek af skrevne svar, bud og point.
   Bruges af index.html (solo + spiller), tavle.html (vært) og node-testene i udvikling/jeopardy/. */
(function (root) {
  "use strict";
  const KAT_PR_RUNDE = 6, SPOR_PR_KAT = 5;
  const ALDRE = ["mellemtrin", "udskoling", "ungdom"];
  const ALDERNAVN = { mellemtrin: "mellemtrinnet (4.–6. kl.)", udskoling: "udskolingen (7.–9. kl.)", ungdom: "ungdomsuddannelserne" };

  /* ---------- tilfældighed med frø ---------- */
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function bland(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- svartjek ---------- */
  const SPOERG = /^(hvad|hva|hvem|hvor|hvornår|hvilken|hvilket|hvilke|hvad for (?:en|et|nogle))\s+(er|var|hedder|hed|kaldes|blev|bliver|e)\s+/;
  function rens(s) {
    return String(s || "").toLowerCase().normalize("NFC")
      .replace(/[«»"“”„'’`´]/g, "").replace(/(\d)\.(?=\d{3}(?!\d))/g, "$1").replace(/[.,!?;:()\[\]]/g, " ")
      .replace(/-/g, " ").replace(/\s+/g, " ").trim();
  }
  function normaliser(s, fri) {
    let t = rens(s);
    t = t.replace(SPOERG, "");
    t = t.replace(/^(en|et|den|det|de|the)\s+/, "");   // kendeord fjernes altid (også i stavekategorier)
    return t.trim();
  }
  function udenDiakritik(s) { return s.replace(/aa/g, "å").replace(/ae/g, "æ").replace(/oe/g, "ø"); }
  function afstand(a, b) { // Damerau-Levenshtein (optimal string alignment)
    const m = a.length, n = b.length; if (Math.abs(m - n) > 3) return 9;
    const d = []; for (let i = 0; i <= m; i++) { d.push(new Array(n + 1).fill(0)); d[i][0] = i; } for (let j = 0; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[m][n];
  }
  /* tastefejl pr. ord: korte ord skal være præcise */
  function tolerance(n, egen) { return egen ? (n <= 7 ? 0 : n <= 12 ? 1 : 2) : (n <= 5 ? 0 : n <= 10 ? 1 : 2); }
  const FYLD = new Set(["det", "er", "var", "jo", "nok", "måske", "hvad", "hvem", "hvor", "da", "så", "den", "en", "et", "de", "ham", "hun", "han", "vel"]);
  function ligner(a, b, egen) {
    if (a === b) return true;
    const ta = a.match(/\d+/g) || [], tb = b.match(/\d+/g) || [];
    if (ta.join(",") !== tb.join(",")) return false;            // tal (årstal, Frederik 7.) skal være præcis ens
    const wa = a.split(" "), wb = b.split(" ");
    if (wa.length === wb.length) return wa.every((w, i) => afstand(w, wb[i]) <= tolerance(wb[i].length, egen));
    const sa = a.replace(/ /g, ""), sb = b.replace(/ /g, "");     // fx "hc andersen" / "h c andersen"
    return afstand(sa, sb) <= tolerance(sb.length, egen);
  }
  /* bestemt/ubestemt form og genitiv: grundlov = grundloven, fyns = fyn */
  const ENDELSER = ["en", "et", "n", "t", "e", "s", "ne", "ene", "erne"];
  function boejning(a, b) { if (b.length < 4) return false; for (const e of ENDELSER) if (a === b + e || b === a + e) return true; return false; }
  /* tjekSvar(skrevet, spor) → {ok, naesten, facit}
     eksakt: stavningen tæller (kun spørgeform, store/små bogstaver og tegn ignoreres). */
  function tjekSvar(skrevet, spor) {
    const svar = (spor.svar || []).filter(Boolean);
    const facit = svar[0] || "";
    const eks = !!spor.eksakt;
    const ind = normaliser(skrevet, !eks);
    if (!ind) return { ok: false, naesten: false, facit, tom: true };
    let naesten = false;
    for (const v of svar) {
      const s = normaliser(v, !eks);
      if (!s) continue;
      if (ind === s) return { ok: true, facit };
      if (eks) { if (afstand(ind, s) <= 1) naesten = true; continue; }
      if (/^\d+$/.test(s)) { if (ind.replace(/\D/g, "") === s && !/\d.*\D.*\d/.test(ind)) return { ok: true, facit }; continue; }
      const a = udenDiakritik(ind), b = udenDiakritik(s);
      const egen = /^[A-ZÆØÅ]/.test(String(v).trim());   // egennavne (Island/Irland) kræver mere præcision
      if (ligner(a, b, egen) || boejning(a, b)) return { ok: true, facit, stavet: a !== b };
      // svaret står i input, og resten er fyldord ("det er h c andersen")
      const i = (" " + a + " ").indexOf(" " + b + " ");
      if (i >= 0) { const rest = (a.slice(0, i) + " " + a.slice(i + b.length)).trim().split(/\s+/).filter(Boolean); if (rest.every(w => FYLD.has(w))) return { ok: true, facit }; }
      if (afstand(a, b) <= tolerance(b.length, egen) + 2) naesten = true;
    }
    return { ok: false, naesten, facit };
  }

  /* ---------- bank ---------- */
  /* bank: {"dansk_udskoling": {domaene, alder, kategorier:[{navn, spor:[...]}], finale:[...]}, ...} */
  function kategorierFor(bank, domaene, alder) {
    const f = bank[domaene + "_" + alder];
    return f ? f.kategorier.map(k => Object.assign({ domaene, alder }, k)) : [];
  }
  function finalerFor(bank, domaene, alder) {
    const f = bank[domaene + "_" + alder];
    return f && f.finale ? f.finale.map(x => Object.assign({ domaene }, x)) : [];
  }
  /* fordel n pladser efter vægte (største rest) */
  function fordel(vaegte, n) {
    const keys = Object.keys(vaegte).filter(k => vaegte[k] > 0);
    const sum = keys.reduce((a, k) => a + vaegte[k], 0);
    if (!sum) return {};
    const res = {}, rest = [];
    let brugt = 0;
    for (const k of keys) { const x = vaegte[k] / sum * n; res[k] = Math.floor(x); brugt += res[k]; rest.push([x - res[k], k]); }
    rest.sort((a, b) => b[0] - a[0]);
    for (let i = 0; brugt < n && i < rest.length; i++, brugt++) res[rest[i][1]]++;
    return res;
  }
  /* cfg: {alder, vaegt:{dansk, danmark, egne}, egne:{kategorier:[{navn,spor}], finale:[...]}, runder:1|2, finale:true, seed}
     → spil: {runder:[{nr, kategorier:[{navn, domaene, spor:[{v, niveau, ledetraad, svar, form, eksakt, forklaring, kilde, dd, brugt}]}]}], finale} */
  /* lækager: et valgt spors svar må ikke stå i et andet valgt spors ledetråd (og omvendt) */
  function svarOrd(sp) { return (sp.svar || []).map(v => rens(v)).filter(v => v.length >= 5); }
  function laekker(sp, valgte) {
    const lt = " " + rens(sp.ledetraad) + " ", mine = svarOrd(sp);
    for (const o of valgte) {
      const olt = " " + rens(o.ledetraad) + " ";
      if (svarOrd(o).some(v => lt.includes(" " + v + " "))) return true;
      if (mine.some(v => olt.includes(" " + v + " "))) return true;
    }
    return false;
  }
  function antalLaek(spil) {
    const alle = spil.runder.flatMap(r => r.kategorier.flatMap(k => k.spor)).filter(x => x && !x.tom).concat(spil.finale ? [spil.finale] : []);
    let n = 0;
    for (const a of alle) { const v = svarOrd(a); for (const b of alle) if (a !== b && v.some(x => (" " + rens(b.ledetraad) + " ").includes(" " + x + " "))) n++; }
    return n;
  }
  /* byg op til 12 tavler ud fra frøet og vælg den med færrest lækager (deterministisk) */
  function byggSpil(bank, cfg) {
    let bedst = null, bedstN = 1e9;
    for (let i = 0; i < 12 && bedstN > 0; i++) {
      const sp = byggEt(bank, Object.assign({}, cfg, { seed: ((cfg.seed || 1) + i * 2654435761) >>> 0 }));
      const n = antalLaek(sp); if (n < bedstN) { bedst = sp; bedstN = n; }
    }
    return bedst;
  }
  function byggEt(bank, cfg) {
    const r = rng(cfg.seed || 1);
    const valgte = [];
    const antalR = cfg.runder === 2 ? 2 : 1;
    const puljer = {
      dansk: bland(kategorierFor(bank, "dansk", cfg.alder), r),
      danmark: bland(kategorierFor(bank, "danmark", cfg.alder), r),
      egne: bland(((cfg.egne && cfg.egne.kategorier) || []).filter(k => k.spor && k.spor.length).map(k => Object.assign({ domaene: "egne" }, k)), r)
    };
    const vaegt = Object.assign({ dansk: 1, danmark: 1, egne: 0 }, cfg.vaegt || {});
    for (const k in vaegt) if (!puljer[k] || !puljer[k].length) vaegt[k] = 0;
    const runder = [];
    for (let rn = 1; rn <= antalR; rn++) {
      const ford = fordel(vaegt, KAT_PR_RUNDE);
      let valgt = [];
      for (const k in ford) for (let i = 0; i < ford[k] && puljer[k].length; i++) valgt.push(puljer[k].shift());
      // fyld op fra andre puljer, hvis en pulje løb tør
      for (const k of ["egne", "dansk", "danmark"]) while (valgt.length < KAT_PR_RUNDE && puljer[k].length && (vaegt[k] > 0 || !Object.values(vaegt).some(x => x > 0))) valgt.push(puljer[k].shift());
      for (const k of ["dansk", "danmark", "egne"]) while (valgt.length < KAT_PR_RUNDE && puljer[k].length) valgt.push(puljer[k].shift());
      valgt = bland(valgt, r);
      const kats = valgt.map(k => ({
        navn: k.navn, domaene: k.domaene,
        spor: [1, 2, 3, 4, 5].map(niv => {
          const mulige = bland(k.spor.filter(s => (s.niveau || 0) === niv), r);
          let s = mulige.find(x => !laekker(x, valgte)) || mulige[0];
          if (!mulige.length) s = k.spor[niv - 1];
          if (s) valgte.push(s);
          return s ? { v: niv * 100 * rn, niveau: niv, ledetraad: s.ledetraad, svar: s.svar, form: s.form || "Hvad er", eksakt: !!s.eksakt, forklaring: s.forklaring || "", kilde: s.kilde || "", dd: false, brugt: false } : null;
        })
      }));
      // tomme felter (egne kategorier med færre end 5) markeres brugt
      kats.forEach(k => k.spor.forEach((s, i) => { if (!s) k.spor[i] = { v: (i + 1) * 100 * rn, tom: true, brugt: true }; }));
      // Daily Double: 1 i første runde, 2 i anden – mest i de nederste rækker, aldrig to i samme kategori
      const ddAntal = rn === 1 ? 1 : 2, brugteKat = new Set();
      for (let n = 0, forsoeg = 0; n < ddAntal && forsoeg < 200; forsoeg++) {
        const ki = Math.floor(r() * kats.length), ri = [2, 3, 3, 4, 4, 1][Math.floor(r() * 6)];
        const s = kats[ki] && kats[ki].spor[ri];
        if (!s || s.tom || s.dd || brugteKat.has(ki)) continue;
        s.dd = true; brugteKat.add(ki); n++;
      }
      runder.push({ nr: rn, kategorier: kats });
    }
    let finale = null;
    if (cfg.finale !== false) {
      const fv = [];
      if (vaegt.egne > 0 && cfg.egne && cfg.egne.finale) fv.push(...cfg.egne.finale.filter(f => f && f.ledetraad));
      if (!fv.length) for (const d of ["dansk", "danmark"]) if (vaegt[d] > 0) fv.push(...finalerFor(bank, d, cfg.alder));
      if (!fv.length) for (const d of ["dansk", "danmark"]) fv.push(...finalerFor(bank, d, cfg.alder));
      if (fv.length) { const fb = bland(fv, r), f = fb.find(x => !laekker(x, valgte)) || fb[0]; finale = { kategori: f.kategori, ledetraad: f.ledetraad, svar: f.svar, form: f.form || "Hvad er", eksakt: !!f.eksakt, forklaring: f.forklaring || "", kilde: f.kilde || "" }; }
    }
    return { runder, finale };
  }

  /* ---------- bud ---------- */
  function maxDD(point, rundeNr) { return Math.max(point, 500 * rundeNr); }
  function gyldigtDD(bud, point, rundeNr) { bud = Math.floor(Number(bud)); return Number.isFinite(bud) && bud >= 5 && bud <= maxDD(point, rundeNr) ? bud : null; }
  function gyldigtFinaleBud(bud, point) { bud = Math.floor(Number(bud)); return Number.isFinite(bud) && bud >= 0 && bud <= Math.max(0, point) ? bud : null; }
  function svarform(spor) { const f = (spor.form || "Hvad er").replace(/\?$/, ""); return f + " " + (spor.svar && spor.svar[0] || "") + "?"; }
  function laeseTid(tekst) { const ord = String(tekst || "").split(/\s+/).length; return Math.min(9, Math.max(3, 1.2 + ord * 0.28)); }
  function rundeFaerdig(runde) { return runde.kategorier.every(k => k.spor.every(s => s.brugt)); }

  /* ---------- egne kategorier: del som link (gzip + base64url) ---------- */
  async function pak(obj) {
    const data = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === "undefined") return "j" + btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const cs = new Blob([data]).stream().pipeThrough(new CompressionStream("gzip"));
    const buf = new Uint8Array(await new Response(cs).arrayBuffer());
    let bin = ""; for (const b of buf) bin += String.fromCharCode(b);
    return "z" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  async function udpak(str) {
    const t = str[0], b64 = str.slice(1).replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
    if (t === "j") return JSON.parse(decodeURIComponent(escape(bin)));
    const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(ds).text());
  }
  /* rens et tavlesæt fra en fil/link (data udefra) */
  function rensSaet(o) {
    const str = (x, n) => String(x == null ? "" : x).slice(0, n);
    const spor = s => ({ niveau: Math.min(5, Math.max(1, Math.floor(Number(s && s.niveau) || 1))), ledetraad: str(s && s.ledetraad, 300), svar: (Array.isArray(s && s.svar) ? s.svar : String((s && s.svar) || "").split(/[,;|]/)).map(x => str(x, 80).trim()).filter(Boolean).slice(0, 12), form: str(s && s.form || "Hvad er", 20), eksakt: !!(s && s.eksakt), forklaring: str(s && s.forklaring, 300) });
    return {
      navn: str(o && o.navn || "Mit tavlesæt", 60),
      kategorier: (Array.isArray(o && o.kategorier) ? o.kategorier : []).slice(0, 24).map(k => ({ navn: str(k && k.navn, 40), spor: (Array.isArray(k && k.spor) ? k.spor : []).slice(0, 10).map(spor).filter(s => s.ledetraad && s.svar.length) })).filter(k => k.navn && k.spor.length),
      finale: (Array.isArray(o && o.finale) ? o.finale : []).slice(0, 5).map(f => Object.assign(spor(f), { kategori: str(f && f.kategori, 40) })).filter(f => f.ledetraad && f.svar.length)
    };
  }

  /* ---------- store tekster passer altid i bredden og højden (browser) ---------- */
  function tilpasTekst(el) {
    const st = el.style; st.fontSize = "";
    let s = parseFloat(getComputedStyle(el).fontSize) || 40;
    const maxH = innerHeight * (el.closest(".spor") ? 0.52 : 0.42);
    for (let i = 0; i < 40 && s > 15 && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > maxH); i++) { s *= 0.93; st.fontSize = s + "px"; }
  }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    let ventende = false;
    const alle = () => { ventende = false; document.querySelectorAll(".spor .tekst, .midt .tekst").forEach(tilpasTekst); };
    const planlaeg = () => { if (!ventende) { ventende = true; requestAnimationFrame(alle); } };
    const start = () => { new MutationObserver(planlaeg).observe(document.body, { childList: true, subtree: true }); addEventListener("resize", planlaeg); if (document.fonts) document.fonts.ready.then(planlaeg); };
    if (document.body) start(); else addEventListener("DOMContentLoaded", start);
  }

  const API = { KAT_PR_RUNDE, SPOR_PR_KAT, ALDRE, ALDERNAVN, rng, bland, normaliser, afstand, tjekSvar, byggSpil, fordel, maxDD, gyldigtDD, gyldigtFinaleBud, svarform, laeseTid, rundeFaerdig, pak, udpak, rensSaet };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Jeopardy = API;
})(typeof self !== "undefined" ? self : this);
