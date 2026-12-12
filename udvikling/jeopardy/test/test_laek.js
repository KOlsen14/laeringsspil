// node udvikling/jeopardy/test/test_laek.js – tæller tavler, hvor et svar står i en anden ledetråd i samme spil
const J = require("../../../jeopardy/motor.js"); global.window = {}; require("../../../jeopardy/bank.js"); const B = window.JEOPARDY_BANK;
const rens = s => String(s).toLowerCase().replace(/[.,!?;:()'"«»–-]/g, " ").replace(/\s+/g, " ").trim();
let tavler = 0, medLaek = 0; const eks = [];
for (const alder of J.ALDRE) for (let seed = 1; seed <= 300; seed++) {
  const sp = J.byggSpil(B, { alder, runder: 2, finale: true, seed, vaegt: { dansk: seed % 4, danmark: 3 } });
  const alle = sp.runder.flatMap(r => r.kategorier.flatMap(k => k.spor)).filter(x => !x.tom).concat(sp.finale ? [sp.finale] : []);
  tavler++; let fundet = false;
  for (const a of alle) for (const b of alle) if (a !== b) for (const v of a.svar.map(rens).filter(v => v.length >= 5)) if ((" " + rens(b.ledetraad) + " ").includes(" " + v + " ")) { fundet = true; if (eks.length < 6) eks.push(`${alder}: "${v}" står i: ${b.ledetraad}`); }
  if (fundet) medLaek++;
}
console.log(`${medLaek} af ${tavler} spil har en lækage (${(medLaek / tavler * 100).toFixed(1)} %)`); eks.forEach(e => console.log("  " + e));
