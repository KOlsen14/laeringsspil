const S = require("/tmp/revB/udvikling/redaktionen/saetning.js");
const t = ["Bussen kørte.", "Da regnen faldt, kørte bussen, som alle elskede, fordi den var gul.",
 "Da regnen, som alle hadede, faldt, kørte bussen, som var gul, fordi alle, der sad i den, sang, mens de ventede, at de kom hjem.",
 "Bussen som kørte da regnen faldt fordi alle sang stoppede.",
 "Fordi, regnen, som, da, alle, bussen, at, der.",
 "Da den da den som den der den fordi den at den, kørte bussen.",
 "Hvis regnen, som faldt, da bussen, der kørte, fordi alle, som sad, sov, stoppede, så alle at de var våde."];
for (const x of t) { const r = S.analyser(x); const s = r.saetninger[0] || {}; console.log(r.saetninger.length, s.point, s.stjerner, s.struktur, (s.kommaFejl||[]).length, "|", x.slice(0,70)); }
