// lille syntetisk bank til motortest (ikke rigtigt indhold)
const kat = (dom, alder, i) => ({ navn: `${dom}-kat-${i}`, spor: [1,1,2,2,3,3,4,4,5,5].map((n, j) => ({ niveau: n, ledetraad: `Ledetråd ${dom} ${i} ${j}`, svar: [`svar${dom}${"abcdefghijkl"[i]}x${"abcdefghij"[j]}`], form: "Hvad er", eksakt: false, forklaring: "", kilde: "" })) });
const bank = {};
for (const d of ["dansk", "danmark"]) for (const a of ["mellemtrin", "udskoling", "ungdom"]) bank[d + "_" + a] = { domaene: d, alder: a, kategorier: Array.from({ length: 12 }, (_, i) => kat(d, a, i)), finale: [{ kategori: "F", ledetraad: "Finale " + d, svar: ["finale" + d], form: "Hvad er" }] };
module.exports = bank;
