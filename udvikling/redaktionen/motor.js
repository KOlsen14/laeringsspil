/* Tekstværkstedet – motor (mellemrumsmotor, tekstretter, trykfejl-generator).
   Bruges både i spillet (indsættes af build.py) og i node-testene (require).
   Ren logik – ingen DOM. Ret HER, og kør build.py bagefter. */
(function (root) {
"use strict";
const TYPE = {R1: "klik", R2: "klik", R3: "klik", R4: "klik", R5: "klik", R6: "vaelg", R7: "stort", R8: "afsnit", R9: "vaelg", R10: "vaelg"};
/* v3 §1: ÉN fælles tegnmenu i alle klik-opgaver (alle baner, store tekster og holdtekster): intet · komma · punktum · ?
   Intet "!": ingen opgave kræver det, og "!" efter en bydeform må ikke dømmes forkert (REVIEW_V2 hul 1).
   Stort bogstav efter punktum/? sætter spillet selv (shown). */
const MENU_ALLE = [["", "intet"], [",", "komma"], [".", "punktum"], ["?", "?"]];
const MENU = {R1: MENU_ALLE, R2: MENU_ALLE};
const menuFor = () => MENU_ALLE;
const END = /[.?!]$/;
const isUp = c => !!c && c !== c.toLowerCase() && c === c.toUpperCase();
const upFirst = w => { const i = w.search(/\p{L}/u); return i < 0 ? w : w.slice(0, i) + w[i].toUpperCase() + w.slice(i + 1); };
const lowFirst = w => { const i = w.search(/\p{L}/u); return i < 0 ? w : w.slice(0, i) + w[i].toLowerCase() + w.slice(i + 1); };
const firstLetter = w => { const m = w.match(/\p{L}/u); return m ? m[0] : ""; };
const core = w => w.replace(/\(,\)|[^\p{L}]/gu, "");
/* {RV1} = indlejret replikvalg i en stor tekst (ikke et mellemrum) */
const PH = /^\{RV\d+\}$/;

/* Navne: ord med stort MIDT i en sætning (ikke efter . ? ! : anførselstegn, ¶ eller {RV}), som aldrig står med
   lille et andet sted i teksterne og ikke er et stopord – plus en kendt navneliste (kendte).
   Bruges i R1, så "Asta" ikke vises som "asta", mens "Jeg", "Ingen", "Hvem", "Nu" … ikke røber en sætningsgrænse. */
const STOP = new Set(("jeg du han hun vi i de den det der man hvem hvad hvor hvorfor hvordan hvornår hvis når da nu ingen intet alle " +
  "kom gå bliv se ser vil kan skal må er var har og men eller for så at som om kære hej tak ja nej her derfor bagefter pludselig").split(" "));
function names(bank, kendte) {
  const cand = new Set(), lav = new Set();
  for (const o of bank || []) {
    if (!o || !o.tekst) continue;
    let start = true;
    for (const t of String(o.tekst).split(/\s+/)) {
      if (t === "¶" || t === "(¶)" || !t) { start = true; continue; }
      if (PH.test(t)) { start = true; continue; }
      const c = core(t);
      if (c && !isUp(c[0])) lav.add(c.toLowerCase());
      if (/^["»«“”]/.test(t)) start = true;
      if (!start && c && isUp(firstLetter(t)) && c.length > 1 && c !== "I") cand.add(c);
      start = /[.?!:]["»«”]?$/.test(t.replace(/\(,\)$/, "").replace(/\(\.\)$/, "."));
    }
  }
  const s = new Set();
  for (const c of cand) if (!lav.has(c.toLowerCase()) && !STOP.has(c.toLowerCase())) s.add(c);
  for (const k of kendte || []) if (k && isUp(firstLetter(k))) s.add(core(k));
  return s;
}
/* Navnesættet for hele spillet: bank + spor + store tekster + replikvalg; kendte = personers egennavne
   (ord med stort i personnavne, der ikke er titler – "Træner Hansen" → Hansen) */
function navnesaet(bank, KV, H) {
  const spor = H && H.kapitler ? H.kapitler.flatMap(k => k.spor || []).filter(s => s.tekst) : [];
  const alle = (bank || []).concat(spor, (KV || []).map(K => ({tekst: K.stortekst.tekst})), (KV || []).flatMap(K => (K.stortekst.replikvalg || []).map(r => ({tekst: r.facit}))), (bank || []).filter(o => o.facit).map(o => ({tekst: o.facit})));
  const titel = /^(træner|assistenttræner|praktikanten|redaktøren|forfatteren|lektor|pedellen|den|livs|veninde)$/i;
  /* låsekoder, der er et fuldt navn (to ord med stort, fx "Ellen Vinter"), er også kendte navne */
  const laasNavne = (KV || []).map(K => (K.laas || {}).facit).filter(f => f && f.split(" ").length >= 2 && f.split(" ").every(w => isUp(firstLetter(w))));
  const kendte = (KV || []).flatMap(K => [K.ankomst.npc, (K.dintur || {}).npc]).concat(laasNavne).filter(Boolean).flatMap(n => n.split(" ")).filter(w => isUp(firstLetter(w)) && !titel.test(w));
  return names(alle, kendte);
}
/* parse(opgave, navne) → model. Modellen kender facit; brugerfladen viser kun model.words[i].base/vis(). */
function parse(o, nm) {
  const bane = o.bane, type = o.type || TYPE[bane];
  if (type === "vaelg") return {type, bane, id: o.id};
  const toks = String(o.tekst).trim().split(/\s+/);
  if (type === "afsnit") {
    const words = [], gaps = [];
    for (const t of toks) {
      if (t === "¶" || t === "(¶)") { if (gaps.length) { gaps[gaps.length - 1].req = t === "¶"; gaps[gaps.length - 1].opt = t === "(¶)"; } continue; }
      words.push({t: t.replace(/\(,\)/g, ",")});
      gaps.push({click: false, req: false, opt: false});
    }
    words.forEach((w, i) => { gaps[i].click = i < words.length - 1 && /[.?!]["»]?$/.test(w.t); });
    return {type, bane, id: o.id, words, gaps, needed: 1};
  }
  if (type === "stort") {
    const words = toks.map(t => { const w = t.replace(/\(,\)/g, ","); return {t: lowFirst(w), req: isUp(firstLetter(w))}; });
    const needed = words.filter(w => w.req).length;
    return {type, bane, id: o.id, words, needed};
  }
  /* klik: R1 fjerner . ? ! efter ord; R2–R5 fjerner alle komma. Startkomma kræves (v3): "(,)" = påkrævet komma.
     Pr. mellemrum: req = facit, opt = intet er også rigtigt, alt = andre tegn, der også er rigtige,
     gul = godkendt, men markeret gult (komma, hvor facit er punktum mellem to helsætninger uden bindeord). */
  const words = [], gaps = [];
  let prevEnd = true;
  const naeste = i => toks[i + 1] || "";
  toks.forEach((t, i) => {
    let w = t, req = "", opt = false, alt = [], gul = [];
    if (bane === "R1") {
      /* (.) = komma foran og/men/eller/for/så i en stor tekst med en senere komma-runde: intet, punktum og komma er rigtige */
      if (/\(\.\)$/.test(w)) { w = w.slice(0, -3); req = "."; opt = true; alt = [","]; }
      /* (,) i en R1-runde = et komma, som en senere komma-runde bedømmer: intet og komma er neutrale */
      else if (/\(,\)$/.test(w)) { w = w.slice(0, -3); alt = [","]; }
      else { const m = w.match(/^(.*?)([.?!])$/); if (m) { w = m[1]; req = m[2]; } }
      if (req === "." && !opt && i < toks.length - 1 && !PH.test(naeste(i)) && !/^["»«“”]/.test(naeste(i))) (BINDE.test(ren(naeste(i))) ? alt : gul).push(",");
    }
    else if (/\(,\)$/.test(w)) { w = w.slice(0, -3); req = ","; }
    else if (/,$/.test(w)) { w = w.slice(0, -1); req = ","; if (BINDE.test(ren(naeste(i)))) alt = ["."]; }   /* punktum foran og/men/eller/for/så godkendes (regel 1) */
    const low = bane === "R1" && i > 0 && prevEnd && !(nm && nm.has(core(w)));
    words.push({base: low ? lowFirst(w) : w, lowered: low});
    const fixedEnd = /[.?!:;]$/.test(w);
    /* R1: et komma, der står fast i teksten, er ikke et mellemrum (ellers "sent,.") */
    gaps.push({req, opt, alt, gul, click: bane === "R1" ? !/,$/.test(w) : (i < toks.length - 1 && !fixedEnd && !PH.test(w))});
    prevEnd = bane === "R1" ? !!req && !opt : END.test(w);
  });
  const needed = gaps.filter(g => g.click && !g.opt && g.req).length;
  return {type, bane, id: o.id, words, gaps, needed};
}
const blank = m => m.type === "klik" ? m.gaps.map(() => "") : m.type === "vaelg" ? null : m.words.map(() => false);

/* Det eleven ser: ord-tekst ud fra elevens valg (alle klik-baner: stort bogstav efter . ? automatisk) */
function shown(m, ans, i) {
  const w = m.words[i];
  if (m.type === "klik") { const prev = i > 0 ? ans[i - 1] : ""; return i > 0 && /[.?!]/.test(prev || "") ? upFirst(w.base) : w.base; }
  if (m.type === "stort") return ans[i] ? upFirst(w.t) : w.t;
  return w.t;
}

/* Facit. sys bruges kun ved (.)-mellemrum i R1 (0 = intet, ellers punktum); startkomma er altid med (v3) */
function facit(m, sys) {
  if (m.type === "klik") return m.gaps.map(g => g.opt ? (sys === 0 ? "" : g.req) : g.req);
  if (m.type === "stort") return m.words.map(w => w.req);
  if (m.type === "afsnit") return m.gaps.map(g => g.req);
  return null;
}

/* Bedømmelse. Giver pr. mellemrum/ord: null (neutral), "ok", "gul" (godkendt, gul markering) eller en fejlkode.
   grade(model, svar): startkomma kræves altid (v3 – intet systemvalg). Tredje parameter (sys) ignoreres (bagudkompatibel).
   "gul" tæller som rigtigt (ok), men giver ingen bonus for det sted. */
function grade(m, ans) {
  const res = [];
  let placed = 0;
  if (m.type === "klik") {
    m.gaps.forEach((g, i) => {
      const a = ans[i] || "";
      if (g.click && a) placed++;
      if (!g.click) { res.push(null); return; }
      if (a === g.req) res.push(g.req ? "ok" : null);
      else if (!a && g.opt) res.push(null);
      else if ((g.alt || []).includes(a)) res.push(g.req ? "ok" : null);
      else if ((g.gul || []).includes(a)) res.push("gul");
      else if (!g.req) res.push(a === "," && !/R5/.test(m.bane || "") ? "komma-ekstra" : "ekstra");
      else if (!a) res.push("mangler");
      else if (a === "," && /[.?!]/.test(g.req)) res.push("splejs");
      else res.push("forkert");
    });
  } else if (m.type === "stort") {
    m.words.forEach((w, i) => { const a = !!ans[i]; if (a) placed++; res.push(a === w.req ? (w.req ? "ok" : null) : w.req ? "stort-mangler" : "stort-ekstra"); });
  } else if (m.type === "afsnit") {
    m.gaps.forEach((g, i) => { const a = !!ans[i]; if (a) placed++; if (!g.click || g.opt) { res.push(a && g.opt ? "ok" : null); return; } res.push(a === g.req ? (g.req ? "ok" : null) : g.req ? "afsnit-mangler" : "afsnit-ekstra"); });
  }
  const wrong = res.filter(r => r && r !== "ok" && r !== "gul").length;
  const gul = res.map((r, i) => r === "gul" ? i : -1).filter(i => i >= 0);
  const need = m.type === "afsnit" ? 1 : Math.max(m.needed ? 1 : 0, Math.ceil(0.6 * m.needed));
  return {ok: wrong === 0, res, wrong, placed, need, gul, chosen: true, unlocked: placed >= need};
}
const HVORFOR = {
  mangler: "Her mangler et tegn.",
  ekstra: "Her skal der ikke stå noget.",
  /* v3.1 (31.12): overflødigt komma – udsagnsledstesten (ikke i R5, hvor opremsning, tiltale og svarord har komma uden udsagnsled) */
  "komma-ekstra": "Her skal der ikke være komma. Har begge sider sit eget udsagnsled (og grundled)? Mangler det på den ene side, er det ikke to sætninger – så intet komma.",
  forkert: "Her skal der stå et andet tegn.",
  splejs: "Her slutter en sætning. Prøv et andet tegn.",
  gul: "Her kan du sætte punktum eller bruge et bindeord – det gør sætningen tydeligere.",
  "stort-mangler": "Skal dette ord have stort begyndelsesbogstav?",
  "stort-ekstra": "Dette ord skal skrives med lille.",
  "afsnit-mangler": "Her skifter teksten – tid, sted, person eller emne.",
  "afsnit-ekstra": "Her hænger teksten sammen – intet nyt afsnit."
};
/* Hjælp fra butikken: ét sted, hvor der SKAL stå noget, som eleven ikke har sat (siger ikke hvilket tegn) */
function tip(m, ans, rnd) {
  const r = grade(m, ans), c = [];
  r.res.forEach((x, i) => { if (x === "mangler" || x === "stort-mangler" || x === "afsnit-mangler") c.push(i); });
  if (!c.length) return -1;
  return c[Math.floor((rnd || Math.random)() * c.length)];
}
/* Facit som ren tekst (til trykfejl-jagt og spor). Startkomma er altid med (v3); sys ignoreres */
function plain(o) {
  return String(o.tekst).replace(/\s*\(¶\)\s*|\s*¶\s*/g, " ").replace(/\(,\)/g, ",").replace(/\s+/g, " ").trim();
}

/* ---------- Stor tekst: korrekturrunder ----------
   Kategorier: E = . ? ! (R1), C = komma (R2–R5), K = store bogstaver (R7), P = afsnit (R8).
   Runde r: tidligere runders tegn står rettet, senere runders fjernes, den aktuelle er opgaven.
   R1 før en komma-runde: hvert komma foran og/men/eller/for/så bliver "(.)" =
   intet, punktum og komma er rigtige; alle andre kommaer bliver "(,)" = intet og komma er neutrale (bedømmes i komma-runden). valg = indeks (i hele teksten) hvor eleven valgte punktum:
   dér står punktum + stort bogstav i de næste runder, og kommaet udgår af komma-runden. */
const KAT = {R1: "E", R2: "C", R3: "C", R4: "C", R5: "C", R7: "K", R8: "P"};
const BINDE = /^(og|men|eller|for|så)$/i;
/* Regel 1 (mild): i en R1-runde før en komma-runde godkendes BÅDE intet og punktum ved hvert mellemrum,
   hvor det endelige tegn er komma foran og/men/eller/for/så – uden at gætte på, om det er to helsætninger.
   Hellere for mild end at dømme et forsvarligt punktum forkert. */
const ren = w => String(w || "").replace(/\(,\)|\(\.\)/g, "").replace(/[^\p{L}]/gu, "").toLowerCase();
const kommaFoerBindeord = (full, i) => /,$/.test(full[i]) && !/\(,\)$/.test(full[i]) && BINDE.test(ren(full[i + 1]));
function rundeTekst(st, r, valg) {
  const runder = st.runder, cur = runder[r], kat = KAT[cur];
  const later = new Set(runder.slice(r + 1).map(b => KAT[b]));
  const r1 = runder.indexOf("R1"), vs = new Set(r1 >= 0 && r > r1 ? (valg || []) : []);
  const full = String(st.tekst).trim().split(/\s+/);
  const toks = [], idx = [];
  full.forEach((t0, i) => {
    let t = t0;
    if ((t === "¶" || t === "(¶)") && cur !== "R8") return;
    /* et ord, der kommer efter elevens valgfrie punktum, får stort bogstav (står rettet) */
    let prev = i - 1; while (prev >= 0 && (full[prev] === "¶" || full[prev] === "(¶)")) prev--;
    const efterValg = prev >= 0 && vs.has(prev);
    if (vs.has(i)) t = t.replace(/(\(,\)|,)$/, "") + ".";   /* elevens punktum står rettet; kommaet udgår af komma-runden */
    else if (later.has("C") && kat !== "C") {
      const optP = cur === "R1" && kommaFoerBindeord(full, i);
      const k = /(\(,\)|,)$/.test(t);
      t = t.replace(/(\(,\)|,)$/, "") + (optP ? "(.)" : k && cur === "R1" ? "(,)" : "");
    } else if (kat !== "C") t = t.replace(/\(,\)$/, ",");
    if (efterValg) t = upFirst(t);
    toks.push(t); idx.push(i);
  });
  return {tekst: toks.join(" "), idx};
}
/* Runde r i kvarterets store tekst som opgave. runde_regler (fx {"R2": ["R2","R3"]}): én runde kan dække flere regler.
   Svaret logges som rundens FØRSTE regel (bane), qid = "ST-K1-R1"; forklaringen er rundens egen. */
function rundeOpgave(K, r, valg) {
  const st = K.stortekst, b = st.runder[r], d = rundeTekst(st, r, valg);
  const regler = ((st.runde_regler || {})[b] || [b]).slice();
  return {id: "ST-" + K.id + "-" + regler[0], bane: regler[0], type: TYPE[b], tekst: d.tekst, idx: d.idx, regler,
    forklaring: (st.forklaringer || {})[b] || "", delregel: "stor tekst " + regler.join("+")};
}
/* Hvilke valgfrie punktummer eleven satte i R1-runden → indeks i hele teksten */
function rundeValg(m, ans, idx) { const out = []; m.gaps.forEach((g, i) => { if (g.opt && g.req === "." && ans[i] === ".") out.push(idx[i]); }); return out; }

/* ---------- Trykfejl-jagt: tre korte sætninger, én med fejl ---------- */
const TF_KILDE = {R6: "R1", R8: "R1", R9: "R2", R10: "R5"};
function trykfejl(bank, bane, rnd) {
  rnd = rnd || Math.random;
  const src = TF_KILDE[bane] || bane;
  const pool = bank.filter(o => o.bane === src && o.tekst);
  const sents = [];
  for (const o of pool) {
    const t = plain(o), ss = t.match(/[^.?!]+[.?!]/g) || [];
    ss.forEach((s, k) => { s = s.trim(); const n = s.split(" ").length; if (n >= 3 && n <= 11) sents.push({s, o, next: (ss[k + 1] || "").trim()}); });
  }
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let bad = null, badFrom = null;
  for (const c of shuf(sents)) {
    if (src === "R1") {
      /* to sætninger løber sammen uden tegn (aldrig komma – se VIDEN §2), eller ? er skiftet ud med . */
      if (/\?$/.test(c.s)) { bad = c.s.replace(/\?$/, "."); badFrom = c; break; }
      if (c.next && c.next.split(" ").length <= 7 && c.s.split(" ").length <= 8) { bad = c.s.replace(/[.?!]$/, "") + " " + lowFirstNotName(c.next, bank); badFrom = c; break; }
    }
    else if (src === "R7") { const ws = c.s.split(" "); const k = ws.findIndex((w, i) => i > 0 && isUp(firstLetter(w))); if (k > 0) { ws[k] = lowFirst(ws[k]); bad = ws.join(" "); badFrom = c; break; } }
    else { const ws = c.s.split(" "); const ks = ws.map((w, i) => /,$/.test(w) ? i : -1).filter(i => i >= 0); if (ks.length) { const k = ks[Math.floor(rnd() * ks.length)]; ws[k] = ws[k].slice(0, -1); bad = ws.join(" "); badFrom = c; break; } }
  }
  if (!bad) return null;
  const good = shuf(sents.filter(c => c.o !== badFrom.o && c.s !== badFrom.s)).slice(0, 2).map(c => c.s);
  if (good.length < 2) return null;
  const svar = shuf([bad].concat(good));
  return {svar, facit: bad, bane: src};
}
function lowFirstNotName(s, bank) { const nm = names(bank); const w = s.split(" ")[0]; return nm.has(core(w)) ? s : lowFirst(s); }

/* ---------- Tekstretteren (Din tur) ----------
   tekstretter(tekst, bane, navne?) → [{start, slut, spørgsmål}]
   bane: "R1" … "R10" eller flere med + ("R1+R2"). Hjælper, ikke dommer: spørger hellere for lidt end for meget. */
const SUBJ = "jeg|du|han|hun|vi|man";
const LEDS = "da|når|hvis|fordi|selvom|mens";
const SIGE = "siger|sagde|tror|troede|synes|syntes|ved|vidste|håber|håbede|mener|mente|fortalte|lovede|spurgte|tænkte|skrev|skriver|svarede|svarer";
const UGEDAG = "mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag|januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december|jul|påske|pinse";
const ANF = "sagde|spurgte|råbte|hviskede|svarede|skreg|mumlede";
const ci = alt => alt.split("|").map(w => "[" + w[0].toUpperCase() + w[0] + "]" + w.slice(1)).join("|");
const REGLER_FOR = {R9: ["R2", "R3"], R10: ["R1", "R5"]};
/* Punktum der IKKE afslutter en sætning: ordenstal/datoer (2. plads), forkortelser (kr., kl., Kbh.) og forbogstaver (H. C.) */
const FORK = /(^|[^\p{L}])(kl|fx|bl\.a|osv|ca|nr|evt|mht|dvs|f\.eks|pga|o\.l|tlf|s|kr|min|sek|t|km|m|kg|g|l|stk|kbh|d|jf|etc|mv|inkl|ekskl|vha|ift|bl|sml|ml|cm|mm|ang|vedr|mvh|hhv|resp|bd|nb|ps|jan|feb|mar|apr|jun|jul|aug|sep|sept|okt|nov|dec|man|tir|ons|tor|fre|lør|søn)\.$/iu;
function ikkeSlut(before) { return /\d\.$/.test(before) || FORK.test(before) || /(^|[\s.])\p{Lu}\.$/u.test(before); }   /* forbogstav: H.C., A.P. */
/* Antal sætninger (slut-tegn efterfulgt af mellemrum/slut), uden ordenstal og forkortelser */
function saetninger(t) { t = String(t || ""); let n = 0; for (const m of t.matchAll(/[.?!]["»”]?(?=\s|$)/g)) { if (m[0][0] === "." && ikkeSlut(t.slice(0, m.index + 1)) && /\s+\p{Ll}/u.test(t.slice(m.index + 1, m.index + 4))) continue; n++; } return n; }
function tekstretter(tekst, bane, navne) {
  const t = String(tekst || "");
  const out = [];
  /* sikker = fælles regler (stort bogstav, tegn til sidst): skal rettes, kan ikke afvises */
  const add = (start, slut, q, sikker) => { if (start < 0 || slut <= start) return; if (out.some(m => m.start < slut && start < m.slut)) return; const o = {start, slut, "spørgsmål": q}; if (sikker) o.sikker = true; out.push(o); };
  const set = new Set();
  String(bane || "").split("+").forEach(b => { b = b.trim(); if (!b) return; set.add(b); (REGLER_FOR[b] || []).forEach(x => set.add(x)); });
  const re = (src, fl) => new RegExp(src, "g" + (fl || "") + "u");
  const L = "\\p{L}";
  let m;
  if (!t.trim()) return out;
  /* fælles. KUN to ting er sikre fejl (kan ikke afvises): første tegn er et lille bogstav, og teksten slutter uden . ? !
     Alt andet er spørgsmål. Tekst der starter med tal, anførselstegn osv. markeres ikke. */
  const f = t.search(/\p{L}/u), first = t.search(/\S/);
  if (f >= 0 && f === first && t[f] !== t[f].toUpperCase()) { const e = t.slice(f).search(/[^\p{L}]/u); add(f, e < 0 ? t.length : f + e, "Starter teksten med stort bogstav?", true); }
  for (m of t.matchAll(re("[.?!]\\s+(\\p{Ll}" + L + "*)"))) {
    const before = t.slice(0, m.index + 1);
    if (ikkeSlut(before)) continue;
    const s = m.index + m[0].length - m[1].length; add(s, s + m[1].length, "Begynder der en ny sætning her? Hvordan skal ordet så begynde?");
  }
  const tail = t.replace(/\s+$/, "");
  if (!/[.?!]["»«”'’)]*$/.test(tail)) { const s = tail.search(re("\\S+$")); add(Math.max(0, s), tail.length, "Mangler der et tegn til sidst?", true); }

  /* R1: komma mellem to sætninger uden bindeord – må kun spørge neutralt (komma kan være korrekt) */
  if (set.has("R1")) {
    for (m of t.matchAll(re(",\\s+(" + SUBJ + ")\\s+(" + L + "+)", "i"))) {
      const before = t.slice(0, m.index);
      const sStart = Math.max(before.lastIndexOf("."), before.lastIndexOf("?"), before.lastIndexOf("!"), before.lastIndexOf("\n")) + 1;
      const seg = before.slice(sStart).trim().toLowerCase();
      if (new RegExp("^(" + LEDS + "|selv om|efter at|før|inden|om|at|som|der|hvor|hvad|hvem|hvorfor|hvordan|hvis|jo|både)\\b", "u").test(seg)) continue;
      if (/^(hej|hey|hi|halløj|kære|godmorgen|godaften|tak|ja|nej|okay|ok)\b/u.test(seg)) continue;
      if (new RegExp("\\b(" + SIGE + "|og|men|eller|for|så|at|om|som|der|hvis|når|da|fordi|selvom|mens)\\b", "u").test(seg.split(",").pop())) continue;
      if (/^(og|men|eller|for|så|at|som|der|ikke|også)$/i.test(m[2])) continue;
      if (seg.split(/\s+/).length < 3) continue;
      add(m.index, m.index + 1, "Starter der en ny sætning her? Hvis ja, hvilket tegn passer?");
    }
  }
  /* R2: og/men/eller foran nyt grundled + udsagnsled – kun når venstre side selv har et udsagnsled */
  if (set.has("R2")) {
    const VERB = new RegExp("(?:^|[^\\p{L}])(er|var|har|havde|kan|kunne|skal|skulle|vil|ville|må|måtte|gik|går|kom|kommer|tog|tager|fik|får|blev|bliver|så|ser|løb|løber|spiste|spiser|spillede|spiller|vandt|vinder|tabte|taber|sagde|siger|drak|sov|købte|scorede|lavede|ville|\\p{L}+ede|\\p{L}+te)(?![\\p{L}])", "iu");
    const LEDORD = /(^|\s)(at|om|som|der|hvis|når|da|fordi|selvom|mens|hvor|før|efter at|inden)\s/i;
    for (m of t.matchAll(re("(" + L + ")\\s+(og|men|eller)\\s+(" + SUBJ + ")\\s+(" + L + "+)", "i"))) {
      if (/^(og|men|eller|for|så|at|som|der)$/i.test(m[4])) continue;
      if (!VERB.test(" " + m[4])) continue;   /* der skal følge et udsagnsled: "Sara og jeg hjem" er ikke to sætninger */
      const pre = t.slice(0, m.index + 1); let last = pre.split(/[.?!\n,]/).pop().trim();
      /* venstre side efter sidste ledsætningsord (".. sagde at du og jeg skal") skal selv have et udsagnsled */
      let lm; while ((lm = last.match(LEDORD))) last = last.slice(lm.index + lm[0].length);
      if (last.split(/\s+/).length < 2 || /^både\b/i.test(last) || !VERB.test(" " + last)) continue;
      const s = m.index + m[1].length + m[0].slice(m[1].length).search(/\S/);
      add(s, s + m[2].length, "Kommer der et nyt grundled og udsagnsled efter '" + m[2].toLowerCase() + "'? Hvilket tegn passer så – eller ingen?");
    }
  }
  /* R3: sætning der begynder med ledsætning (da/når/hvis/fordi/selvom/mens) uden noget komma */
  if (set.has("R3")) {
    for (const s of t.matchAll(/[^.?!\n]+[.?!]?/g)) {
      const raw = s[0], lead = raw.search(/\S/); if (lead < 0) continue;
      const body = raw.slice(lead), m2 = body.match(new RegExp("^(" + ci(LEDS + "|selv om|efter at") + ")\\s+(" + SUBJ + "|de|den|det|der|min|mit|mine|din|dit|vores|hans|hendes|deres|\\p{Lu}\\p{L}*)\\s", "u"));
      if (!m2 || body.includes(",") || body.split(/\s+/).length < 5) continue;
      const st = s.index + lead;
      add(st, st + m2[1].length, "Begynder sætningen med en ledsætning? Hvor slutter den – og hvilket tegn passer der?");
    }
  }
  /* R4: startkomma kræves i spillet (v3) – spørger ved at/om + grundled efter sige/tro-verber uden komma */
  if (set.has("R4")) {
    /* kun at/om + grundled (ledsætning) – ikke navneform ("håber at vinde") */
    const G = "(?:jeg|du|han|hun|vi|I|de|den|det|der|man|min|mit|mine|hans|hendes|deres|vores|din|dit|\\p{Lu}\\p{L}*)(?![\\p{L}])";
    for (const x of t.matchAll(re("(?<![\\p{L}])(" + SIGE + ")\\s+(at|om)\\s+" + G))) {
      const s = x.index + x[0].length - x[0].slice(x[1].length).trimStart().length;
      add(s, s + x[2].length, "Vi bruger altid startkomma i spillet. Mangler der et komma foran '" + x[2] + "'?");
    }
  }
  /* R5: svarord der står for sig selv (Ja, nej, jo) */
  if (set.has("R5")) {
    for (m of t.matchAll(re("(^|[.?!]\\s+|\\n)(Ja|Nej|Jo|Okay)\\s+(" + L + "+)"))) {
      if (/^(tak|da|så|ja|nej|bare|men|og|for|mere|mindre|bedre|værre|længere|flere|færre|før|hellere|tidligere|senere|oftere)$/i.test(m[3]) || /ere$/i.test(m[3])) continue;   /* jo … jo */
      const s = m.index + m[1].length; add(s, s + m[2].length, "Står '" + m[2] + "' for sig selv her? Hvilket tegn passer så – eller ingen?");
    }
  }
  /* R6: replikker */
  if (set.has("R6")) {
    const Q = "[\"»”]";
    for (m of t.matchAll(re("\\.(" + Q + ")\\s+(" + ANF + ")\\b", "i"))) add(m.index, m.index + 1, "Kommer '" + m[2] + "' efter replikken? Hvilket tegn står så inde i anførselstegnet?");
    for (m of t.matchAll(re("(\\p{L})(" + Q + ")\\s+(" + ANF + ")\\b", "i"))) add(m.index + 1, m.index + 2, "Mangler der et tegn inde i anførselstegnet?");
    /* komma uden for anførselstegnet ("…", sagde hun) er også tilladt (DSN "De små tegn", VIDEN §4) – derfor kun et neutralt spørgsmål */
    for (m of t.matchAll(re("(" + Q + "),\\s+(" + ANF + ")\\b", "i"))) add(m.index + 1, m.index + 2, "Kommaet må gerne stå uden for anførselstegnet. I spillets tekster står det inden for – vil du flytte det?");
    for (m of t.matchAll(re("[?!,](" + Q + ")\\s+(" + ANF.replace(/(^|\|)(\w)/g, (a, p, c) => p + c.toUpperCase()) + ")\\b"))) { const s = m.index + m[0].length - m[2].length; add(s, s + m[2].length, "Skal den anførende sætning efter replikken begynde med stort eller lille?"); }
    for (m of t.matchAll(re("\\b(" + ANF + ")\\s+(" + Q + ")", "i"))) add(m.index, m.index + m[1].length, "Står den anførende sætning før replikken? Hvilket tegn passer så foran anførselstegnet?");
    for (m of t.matchAll(re(":\\s*" + Q + "(\\p{Ll})"))) add(m.index + m[0].length - 1, m.index + m[0].length, "Hvordan begynder replikken – med stort eller lille?");
  }
  /* R7: navne eleven selv har skrevet på listen, og ugedage/måneder/højtider med stort midt i sætningen */
  if (set.has("R7")) {
    for (const n of (navne || []).map(x => String(x).trim()).filter(x => x.length > 1)) {
      const low = lowFirst(n);
      if (low === n) continue;
      for (m of t.matchAll(re("(^|[^\\p{L}])(" + low.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")(?![\\p{L}])"))) { const s = m.index + m[1].length; add(s, s + n.length, "Er '" + n + "' et navn? Hvordan skrives navne?"); }
    }
    for (m of t.matchAll(re("(\\p{L}[,]?\\s+)(" + UGEDAG.split("|").map(upFirst).join("|") + ")\\b"))) { const s = m.index + m[1].length; add(s, s + m[2].length, "Er det en ugedag, måned eller højtid? Hvordan skrives de?"); }
  }
  /* R8: mindst to afsnit */
  if (set.has("R8")) {
    const parts = t.split(/\n\s*\n|\n/).filter(p => p.trim());
    if (parts.length < 2) { const e = t.search(/[.?!]/); add(f < 0 ? 0 : f, e > 0 ? e + 1 : t.length, "Har du delt teksten i to afsnit? Tryk Enter, hvor teksten skifter."); }
  }
  return out.sort((a, b) => a.start - b.start);
}

/* Volapyk-tjek til Din tur: mange ord uden vokal, samme ord igen og igen, eller bogstav-gentagelser */
function volapyk(t) {
  const w = String(t || "").toLowerCase().match(/\p{L}+/gu) || [];
  if (!w.length) return true;
  const n = w.length, uden = w.filter(x => x.length > 1 && !/[aeiouyæøå]/.test(x)).length, gent = w.filter(x => /(\p{L})\1\1/u.test(x)).length;
  if (uden / n > 0.2 || gent / n > 0.2) return true;
  if (n >= 6 && new Set(w).size / n < 0.45) return true;
  if (w.filter(x => x.length > 18).length / n > 0.2) return true;
  return false;
}

/* Kode til kapitlets lås: uden store/små bogstaver, accenter, tegn og mellemrum; én tastefejl er ok (ved 4+ tegn) */
const norm = x => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]/gu, "");
function lev(a, b) { const d = Array.from({length: a.length + 1}, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
/* Godkendt: hele svaret = en kode (1 tastefejl ok ved 4+ tegn), ELLER en kode står som hele ord inde i et kort svar (≤6 ord),
   fx "fredag kl. 12.00" ⊃ "12", "avisens trykkeri" ⊃ "trykkeri". Afvises, hvis svaret også nævner en afleder (forkert svar). */
const toks = x => String(x || "").toLowerCase().replace(/(\d+)[.:]00\b/g, "$1").normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/* opt.min (standard 4): tastefejl tolereres kun i ord/koder med mindst så mange tegn; opt.taltPraecist: tal skal matche præcist.
   Holdkampen bruger {min: 5, taltPraecist: true}; spillets egne låse bruger standarden. */
const tolerant = (b, o) => b.length >= ((o && o.min) || 4) && !(o && o.taltPraecist && /\p{N}/u.test(b));
const tokEq = (a, b, o) => a === b || (tolerant(b, o) && lev(a, b) <= 1);
const inside = (hay, ned, o) => { for (let i = 0; i + ned.length <= hay.length; i++) if (ned.every((w, j) => tokEq(hay[i + j], w, o))) return true; return false; };
function kodeOK(svar, koder, afledere, opt) {
  const v = norm(svar); if (!v) return false;
  const vt = toks(svar);
  /* nævner svaret en afleder (forkert mulighed), afvises det – også selv om koden står der (mere end én mulighed) */
  const afl = (afledere || []).some(a => { const at = toks(a); return at.length && inside(vt, at, opt) && !(koder || []).some(k => inside(toks(k), at, opt)); });
  if (afl && opt && opt.strengAfleder) return false;
  /* tal-låse: et svar med flere tal ("15 16 17 18 19 20") er et haglskud og afvises */
  if (opt && opt.taltPraecist && vt.filter(w => /^\p{N}+$/u.test(w)).length > 1) return false;
  /* med opt.min gælder tastefejl-grænsen pr. ord – også når hele koden sammenlignes ("far" ≠ "fars") */
  const hel = k => { const n = norm(k); if (v === n) return true; if (!(opt && opt.min)) return tolerant(n, opt) && lev(v, n) <= 1; const kt = toks(k); return kt.length === vt.length && kt.every((w, i) => tokEq(vt[i], w, opt)); };
  if ((koder || []).some(hel)) return true;
  if (!vt.length || vt.length > 6) return false;
  if (afl) return false;
  return (koder || []).some(k => { const kt = toks(k); return kt.length && inside(vt, kt, opt); });
}

/* Din tur skal handle om rammens emne (REVIEW_V2 hul 10): mindst ét nøgleord fra rammen (samme ordstamme = de første 5 bogstaver).
   Nøgleord = ord på mindst 4 bogstaver, der ikke er instruktionsord eller småord. Simpelt og venligt – det spørger, dømmer ikke. */
const INSTR = new Set(("skriv skrive mindst sætning sætninger afsnit fordelt eller mellem hele brug bruge nævn navn navne gang opgave kort tekst " +
  "fire seks tre to fem dine dit din hende ham jeres fortæl fortsæt hvorfor betyder noget skal have begynde lade tale andre spørger være svar " +
  "ingen næste står sted mindst hvor hvad hvem selvom hvis eller også bare meget nogle til med om fra den det der som at for men og så " +
  "eller ét én en et dig mig jer hans hendes deres vores alle hver uden person byen byens fordi gamle dame mens efter").split(" "));
function noegleord(ramme) {
  const w = String(ramme || "").toLowerCase().match(/\p{L}+/gu) || [];
  return [...new Set(w.filter(x => x.length >= 4 && !INSTR.has(x)))];
}
function omEmnet(tekst, ramme) {
  const k = noegleord(ramme); if (!k.length) return true;
  const st = x => x.slice(0, Math.min(5, x.length));
  const mine = new Set((String(tekst || "").toLowerCase().match(/\p{L}+/gu) || []).filter(x => x.length >= 4).map(st));
  return k.some(x => mine.has(st(x)));
}
/* Andel af elevens ord-tripler (trigrammer), der findes i kilderne (opgavetekst, eksempler, banktekster). 0–1. */
function kopi(tekst, kilder) {
  const tri = x => { const w = String(x || "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || []; const o = []; for (let i = 0; i + 2 < w.length; i++) o.push(w[i] + " " + w[i + 1] + " " + w[i + 2]); return o; };
  const mine = tri(tekst); if (mine.length < 2) return 0;
  const src = new Set(); for (const k of kilder || []) tri(k).forEach(x => src.add(x));
  return mine.filter(x => src.has(x)).length / mine.length;
}

const API = {MENU_ALLE, noegleord, omEmnet, navnesaet, rundeOpgave, rundeTekst, rundeValg, kommaFoerBindeord, KAT, PH, volapyk, kodeOK, kopi, saetninger, TYPE, MENU, menuFor, names, parse, blank, shown, facit, grade, HVORFOR, tip, plain, trykfejl, tekstretter, upFirst, lowFirst};
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.MOTOR = API;
})(typeof window !== "undefined" ? window : this);
