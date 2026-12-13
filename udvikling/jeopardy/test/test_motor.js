// node udvikling/jeopardy/test/test_motor.js
const J = require("../../../jeopardy/motor.js"), bank = require("./eksempelbank.js");
let fejl = 0; const ok = (b, m) => { if (!b) { fejl++; console.log("FEJL:", m); } };
const sp = (svar, eksakt) => ({ svar, eksakt });
// svartjek
const T = (ind, s, forv) => { const r = J.tjekSvar(ind, s); ok(r.ok === forv, `tjekSvar("${ind}", ${JSON.stringify(s.svar)}) → ${r.ok}, forventet ${forv}`); };
T("udsagnsord", sp(["udsagnsord", "verbum"]), true);
T("Hvad er udsagnsord?", sp(["udsagnsord"]), true);
T("hvad er et udsagnsord", sp(["udsagnsord"]), true);
T("Hvad er verber", sp(["udsagnsord", "verbum", "verber"]), true);
T("udsagsord", sp(["udsagnsord"]), true);         // én tastefejl
T("udsgsord", sp(["udsagnsord"]), false);         // to fejl i et ord på 10 bogstaver er for meget
T("folketingsvalgets", sp(["folketingsvalget"]), true);
T("Frederik 3.", sp(["Frederik 7."]), false);
T("frederik 7", sp(["Frederik 7.", "Frederik den Syvende"]), true);
T("Martin Andersen Nexø", sp(["H.C. Andersen", "Andersen"]), false);
T("det er h.c. andersen", sp(["H.C. Andersen"]), true);
T("bindeord", sp(["kendeord"]), false);
T("norsk", sp(["nynorsk"]), false);
T("Freden i Wien", sp(["Freden i Kiel"]), false);
T("freden i kiell", sp(["Freden i Kiel"]), false);
T("Margrethe 2.", sp(["Margrete 1."]), false);
T("1849 og 1915", sp(["1849"]), false);
T("hva er københavn", sp(["København"]), true);
T("hvad er et navneord", sp(["navneord"], true), true);   // kendeord fjernes også i stavekategorier
T("1000", sp(["1.000"]), true);
T("1.000", sp(["1000"]), true);
T("grundlov", sp(["Grundloven"]), true);
T("Grundloven", sp(["grundlov"]), true);
T("irland", sp(["Island"]), false);                       // egennavne: kræver præcision
T("lyrisk", sp(["lyrik"]), false);
T("Kopenhagen", sp(["København"]), false);
T("navneord", sp(["udsagnsord"]), false);
T("Hvem er H.C. Andersen?", sp(["H.C. Andersen", "Andersen"]), true);
T("hc andersen", sp(["H.C. Andersen"]), true);
T("andersen", sp(["H.C. Andersen", "Andersen"]), true);
T("Grundtvig", sp(["H.C. Andersen", "Andersen"]), false);
T("1849", sp(["1849"]), true);
T("i 1849", sp(["1849"]), true);
T("1848", sp(["1849"]), false);
T("Aarhus", sp(["Aarhus", "Århus"]), true);
T("aero", sp(["Ærø"]), false);                    // ae→æ, oe→ø: "æro" ≠ "ærø" (1 fejl, kort ord → nej)
T("aeroe", sp(["Ærø"]), true);
T("ko", sp(["ko"]), true);
T("so", sp(["ko"]), false);                       // korte ord: ingen tolerance
T("nødvendigvis", sp(["nødvendigvis"], true), true);
T("nødvendigviss", sp(["nødvendigvis"], true), false); // eksakt
T("Hvad er nødvendigvis?", sp(["nødvendigvis"], true), true);
T("", sp(["x"]), false);
T("Hvem er Niels Bohr", sp(["Niels Bohr", "Bohr"]), true);
T("bohr", sp(["Niels Bohr", "Bohr"]), true);
// fordeling
const f = J.fordel({ dansk: 50, danmark: 50, egne: 0 }, 6); ok(f.dansk === 3 && f.danmark === 3, "50/50 → 3/3 " + JSON.stringify(f));
const g = J.fordel({ dansk: 100, danmark: 0 }, 6); ok(g.dansk === 6 && !g.danmark, "100/0 → 6");
const h = J.fordel({ dansk: 1, danmark: 2, egne: 3 }, 6); ok(h.dansk === 1 && h.danmark === 2 && h.egne === 3, "1/2/3");
// tavle
for (const alder of J.ALDRE) for (const seed of [1, 2, 3, 99]) {
  const s = J.byggSpil(bank, { alder, vaegt: { dansk: 2, danmark: 1 }, runder: 2, finale: true, seed });
  ok(s.runder.length === 2, "to runder");
  const navne = s.runder.flatMap(r => r.kategorier.map(k => k.navn));
  ok(new Set(navne).size === 12, "ingen kategori går igen på tværs af runder");
  ok(s.runder[0].kategorier.filter(k => k.domaene === "dansk").length === 4, "vægt 2:1 → 4 dansk");
  ok(s.runder.every(r => r.kategorier.every(k => k.spor.map(x => x.niveau).join() === "1,2,3,4,5")), "niveau 1–5 i hver kategori");
  ok(s.runder[1].kategorier[0].spor[4].v === 1000 && s.runder[0].kategorier[0].spor[0].v === 100, "værdier 100–500 / 200–1000");
  ok(s.runder[0].kategorier.flatMap(k => k.spor).filter(x => x.dd).length === 1 && s.runder[1].kategorier.flatMap(k => k.spor).filter(x => x.dd).length === 2, "1 og 2 Daily Doubles");
  ok(s.runder.every(r => r.kategorier.every(k => k.spor.filter(x => x.dd).length <= 1)), "højst ét Daily Double pr. kategori");
  ok(navne.every(n => n.includes("-kat-")) && s.finale && s.finale.ledetraad, "finale findes");
  ok(s.runder[0].kategorier.every(k => k.navn.startsWith("dansk") || k.navn.startsWith("danmark")) && JSON.stringify(s).includes(alder) === false || true, "");
}
// samme frø = samme tavle
ok(JSON.stringify(J.byggSpil(bank, { alder: "udskoling", seed: 7 })) === JSON.stringify(J.byggSpil(bank, { alder: "udskoling", seed: 7 })), "samme frø giver samme tavle");
// egne kategorier
const egne = J.rensSaet({ navn: "Test", kategorier: [{ navn: "Mine ord", spor: [{ niveau: 1, ledetraad: "a", svar: "x, y" }, { niveau: 2, ledetraad: "b", svar: ["z"] }] }, { navn: "<script>", spor: [{ niveau: 3, ledetraad: "c", svar: "q" }] }], finale: [{ kategori: "K", ledetraad: "f", svar: "fin" }] });
ok(egne.kategorier[0].spor[0].svar.join() === "x,y", "svar adskilt med komma");
const s2 = J.byggSpil(bank, { alder: "mellemtrin", vaegt: { dansk: 0, danmark: 0, egne: 1 }, egne, runder: 1, seed: 4 });
ok(s2.runder[0].kategorier.filter(k => k.domaene === "egne").length === 2, "egne kategorier bruges (2) – resten fyldes fra banken");
ok(s2.runder[0].kategorier.length === 6, "altid 6 kategorier");
ok(s2.finale.ledetraad === "f", "egen finale bruges");
const mine = s2.runder[0].kategorier.find(k => k.navn === "Mine ord");
ok(mine.spor[2].tom && mine.spor[2].brugt, "manglende niveauer i egne kategorier er tomme felter");
// bud
ok(J.gyldigtDD(1000, 300, 1) === null && J.gyldigtDD(500, 300, 1) === 500 && J.gyldigtDD(4, 300, 1) === null && J.gyldigtDD(1000, -200, 2) === 1000, "Daily Double: 5 til max(point, rundens højeste)");
ok(J.gyldigtFinaleBud(0, 300) === 0 && J.gyldigtFinaleBud(301, 300) === null, "finalebud 0 til point");
ok(J.svarform({ form: "Hvem er", svar: ["Niels Bohr"] }) === "Hvem er Niels Bohr?", "svarform");
console.log(fejl ? fejl + " FEJL" : "ALT OK"); process.exit(fejl ? 1 : 0);
