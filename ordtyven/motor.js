/* Ordtyven – reglerne. Ren logik, så en maskine kan bevise, at der findes mange løsninger. */
(function (root) {
"use strict";
const D = typeof module !== "undefined" ? require("./data.js") : root.DATA, { ORD, PLADS } = D, IDS = Object.keys(PLADS), MAX = 2;
/* start = {sted: ord}. Uden start er det nat 1, som den står i data.js. Starten huskes, så regningen kan måle bedre og værre. */
const startOrd = (S, p) => S.start ? S.start[p] : PLADS[p].start;
const ny = start => { const st = Object.fromEntries(IDS.map(i => [i, start ? start[i] : PLADS[i].start])); return { w: { ...st }, start: st, lomme: [], fundet: {}, traek: 0, begreb: {} }; };
const form = (p, o) => o ? (PLADS[p].g === "t" ? ORD[o].t : ORD[o].n) || ORD[o].n : "";
const virk = (p, o) => { const v = PLADS[p].v[o || ""]; return { f: v[0], t: v.slice(1) }; };
const saetning = (S, p) => PLADS[p].s.split("___");
/* besjæling: menneskelige ord om ting og natur. Metafor: et stof brugt om et hjerte eller muskler */
function begreb(p, o) { if (!o) return null; const P = PLADS[p]; if (P.ting && ORD[o].men && !(p === "moelle" && o === "arbejder")) return "besjael"; if (P.billed) return "metafor"; return null; }
function noter(S, p) { const o = S.w[p], ny_ = !S.fundet[p + "/" + o]; S.fundet[p + "/" + o] = 1; const b = begreb(p, o); let nytB = null; if (b) { if (!S.begreb[b]) { S.begreb[b] = p + "/" + o; nytB = b; } } return { ny: ny_, b, nytB }; }
function tag(S, p) { if (!S.w[p]) return { fejl: "tom" }; if (S.lomme.length >= MAX) return { fejl: "fuld" }; S.lomme.push(S.w[p]); S.w[p] = ""; S.traek++; return { ok: 1, ...noter(S, p) }; }
function saet(S, p, i) { const o = S.lomme[i]; if (!o) return { fejl: "intet" }; if (ORD[o].kl !== PLADS[p].kl) return { fejl: "klasse", har: ORD[o].kl, skal: PLADS[p].kl }; const gl = S.w[p]; S.w[p] = o; if (gl) S.lomme[i] = gl; else S.lomme.splice(i, 1); S.traek++; return { ok: 1, byttet: gl, ...noter(S, p) }; }

/* ---------- hvad verden tillader ---------- */
const I = (x, ...l) => l.includes(x);
const laage = S => !I(S.w.laage, "laast", "tung");
const sten = S => !I(S.w.sten, "kaempe", "vred", "laast", "tung");
const hund = S => !I(S.w.hund, "knurrer", "arbejder");
const bro = S => I(S.w.bro, "", "sand") ? "falder" : S.w.bro === "glas" && S.lomme.length ? "falder" : "holder";
const paaHavet = S => I(S.w.hav, "kold", "lille", "laast");
const passerSur = S => I(S.w.passer, "", "arbejder", "knurrer") && !I(S.w.hjerte, "guld", "trae", "staal");
const doer = S => I(S.w.doer, "tung", "laast", "gloed", "lille") ? "doer" : passerSur(S) ? "passer" : "";
/* han kan kun passe lampen, hvis han selv kan komme ind ad døren */
const passerTaender = S => S.w.passer === "arbejder" && doer(S) === "" && I(S.w.hjerte, "guld", "trae", "staal") && !I(S.w.lampe, "laast", "skroeb", "lille", "sulten");
const lys = S => S.w.lampe === "gloed" || passerTaender(S);

/* ---------- hvad sker der, når klokken ringer ---------- */
function udfald(S) {
  const h = S.w.hav, k = S.w.skib, v = S.w.vind, L = lys(S);
  if (h === "kold") return k === "gloed" ? "brand" : "is";
  if (h === "lille") return "pyt"; if (h === "laast" || k === "laast") return "stille"; if (h === "sulten") return "aedt"; if (h === "gloed") return "kog";
  if (I(v, "", "sover")) return "stille";
  if (I(h, "kaempe", "modig")) return I(k, "skroeb", "tung") ? "brudt" : "torv";
  const uro = h === "vred" || h === "skroeb" || v === "snurrer";
  if (uro && I(k, "skroeb", "tung", "lille", "kold")) return "brudt";
  if (k === "gloed") return "brand"; if (!L) return "skaer";
  if (k === "lille") return "bitte"; if (I(k, "kaempe", "vred", "sulten")) return "mole";
  return uro ? "storm" : "havn";
}
/* regningen: hvem har fået det bedre og værre, end da natten begyndte? */
function regning(S) { const ud = { bedre: [], vaerre: [], samme: [] }, T = { "+": 1, "0": 0, "-": -1 }; IDS.filter(p => PLADS[p].borger).forEach(p => { const a = T[virk(p, startOrd(S, p)).f], b = T[virk(p, S.w[p]).f]; ud[b > a ? "bedre" : b < a ? "vaerre" : "samme"].push(p); }); return ud; }
const ANTAL = IDS.reduce((a, p) => a + Object.keys(PLADS[p].v).length - 1, 0);
const api = { D, IDS, MAX, ny, form, virk, saetning, begreb, tag, saet, laage, sten, hund, bro, paaHavet, passerSur, doer, passerTaender, lys, udfald, regning, startOrd, ANTAL };
if (typeof module !== "undefined") module.exports = api; else root.Motor = api;
})(typeof self !== "undefined" ? self : this);
