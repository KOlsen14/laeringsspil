// node udvikling/jeopardy/test/test_bank_svar.js – facit godkendes; andre svar i samme kategori/fil godkendes ikke
const J = require("../../../jeopardy/motor.js"); global.window = {}; require("../../../jeopardy/bank.js"); const B = window.JEOPARDY_BANK;
let fejl = 0, n = 0, kollision = [];
for (const [fil, d] of Object.entries(B)) {
  const alle = d.kategorier.flatMap(k => k.spor.map(s => ({ s, kat: k.navn }))).concat((d.finale || []).map(s => ({ s, kat: "FINALE" })));
  for (const { s, kat } of alle) {
    n++;
    for (const v of s.svar) if (!J.tjekSvar(v, s).ok) { fejl++; console.log("FACIT AFVIST:", fil, kat, v); }
    if (!J.tjekSvar(J.svarform(s), s).ok) { fejl++; console.log("SPØRGEFORM AFVIST:", fil, kat, J.svarform(s)); }
    for (const a of alle) if (a.s !== s && a.kat === kat && J.tjekSvar(a.s.svar[0], s).ok) kollision.push(`${fil} / ${kat}: "${a.s.svar[0]}" godkendes som svar på "${s.svar[0]}"`);
  }
}
for (const k of kollision) console.log("KOLLISION:", k);
console.log(`${n} spor tjekket, ${fejl} afviste facit, ${kollision.length} kollisioner`);
process.exit(fejl || kollision.length ? 1 : 0);
