/* Talløbet – opgavegeneratorer, niveau 1–7 (svarer til 1.–7. klasses stof).
   Alt fagligt indhold ligger her. Spillet bruger:
     OPG.themes(niveau)        → liste af temaer {navn, kind, gen()}; gen() giver én port
     OPG.quest(niveau, ops)    → {q, a, cat, op, how}  (opgave til 45-sek.-questen)
     OPG.ops(niveau)           → regnetegn, der kan samles på niveauet
     OPG.parse(tekst)          → tal fra elevens svar ("2,5", "-3", "−3")
     OPG.fmt(tal)              → dansk talformat (komma, rigtigt minustegn)
   En port: {kind, cat, prompt, sign, labels[3], correct, right, wrong(i)}            */
(function (root) {
  "use strict";
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const r3 = x => Math.round(x * 1000) / 1000;
  function fmt(n) { n = r3(n); const s = String(Math.abs(n)).replace(".", ","); return (n < 0 ? "−" : "") + s; }
  function parse(t) {
    t = String(t).trim().replace(/\s/g, "").replace(/[−–]/g, "-").replace(",", ".");
    if (!/^-?\d+(\.\d+)?$/.test(t)) return NaN;
    return Number(t);
  }
  const GRADE = ["", "1. kl.", "2. kl.", "3. kl.", "4. kl.", "5. kl.", "6. kl.", "7. kl."];

  /* ---------- FACIT: én opgave med ét talsvar ---------- */
  // Hver generator: () => {q, a, cat, op, wrong?:[tal, ...]}  (wrong = gode fejlsvar)
  const F = {
    add10: () => { const a = ri(1, 8), b = ri(1, 10 - a); return {q: `${a} + ${b}`, a: a + b, cat: "Plus og minus", op: "+"}; },
    sub10: () => { const a = ri(4, 10), b = ri(1, a - 1); return {q: `${a} − ${b}`, a: a - b, cat: "Plus og minus", op: "−"}; },
    tenFriend: () => { const b = ri(1, 9); return {q: `□ + ${b} = 10`, a: 10 - b, cat: "Tiervenner", op: "+", wrong: [b, 11 - b, 9 - b].filter(x => x >= 0)}; },
    addTens: () => { const a = 10 * ri(1, 7), b = 10 * ri(1, 9 - a / 10); return {q: `${a} + ${b}`, a: a + b, cat: "Hele tiere", op: "+", wrong: [a + b + 10, a + b - 10]}; },
    subTens: () => { const a = 10 * ri(3, 10), b = 10 * ri(1, a / 10 - 1); return {q: `${a} − ${b}`, a: a - b, cat: "Hele tiere", op: "−", wrong: [a - b + 10, a - b - 10]}; },
    addSmall: () => { const t = ri(1, 8), e = ri(0, 7), b = ri(1, 9 - e); return {q: `${10 * t + e} + ${b}`, a: 10 * t + e + b, cat: "Plus og minus", op: "+", wrong: [10 * t + e + b + 10, 10 * t + e + b - 1]}; },
    subSmall: () => { const t = ri(1, 9), e = ri(2, 9), b = ri(1, e); return {q: `${10 * t + e} − ${b}`, a: 10 * t + e - b, cat: "Plus og minus", op: "−", wrong: [10 * t + e - b - 10, 10 * t + e - b + 1]}; },
    add2d: () => { const a1 = ri(1, 6), a2 = ri(0, 8), b1 = ri(1, 8 - a1), b2 = ri(0, 9 - a2); const a = 10 * a1 + a2, b = 10 * b1 + b2; return {q: `${a} + ${b}`, a: a + b, cat: "Plus og minus", op: "+", wrong: [a + b + 10, a + b - 10, a + b + 1]}; },
    sub2d: () => { const a1 = ri(3, 9), a2 = ri(1, 9), b1 = ri(1, a1 - 1), b2 = ri(0, a2); const a = 10 * a1 + a2, b = 10 * b1 + b2; return {q: `${a} − ${b}`, a: a - b, cat: "Plus og minus", op: "−", wrong: [a - b + 10, a - b - 10, a - b + 1]}; },
    hundreds: () => { const a = 100 * ri(1, 8), b = 100 * ri(1, 9 - a / 100); return pick([
      {q: `${a} + ${b}`, a: a + b, cat: "Hele hundreder", op: "+", wrong: [a + b + 100, a + b - 100]},
      {q: `${a + b} − ${b}`, a: a, cat: "Hele hundreder", op: "−", wrong: [a + 100, a - 100 || a + 200]}]); },
    mulSmall: () => { const a = pick([11, 12, 13, 15, 20, 21, 25, 30]), b = ri(2, 4); return {q: `${a} × ${b}`, a: a * b, cat: "Gange med større tal", op: "×", wrong: [a * b + 10, a * b - b, a + b]}; },
    decHalf: () => { const a = ri(1, 6) + 0.5, b = ri(1, 4) + pick([0, 0.5]); return {q: `${fmt(a)} + ${fmt(b)}`, a: r3(a + b), cat: "Decimaltal", op: "+", wrong: [r3(a + b + 1), r3(a + b - 0.5), r3(a + b + 0.5)]}; },
    add20: () => { const a = ri(2, 10), b = ri(2, 10); return {q: `${a} + ${b}`, a: a + b, cat: "Plus og minus", op: "+"}; },
    sub20: () => { const a = ri(8, 20), b = ri(2, a - 2); return {q: `${a} − ${b}`, a: a - b, cat: "Plus og minus", op: "−"}; },
    tab: list => () => { const m = pick(list), k = ri(2, 10); return {q: `${m} × ${k}`, a: m * k, cat: "Gangetabeller", op: "×", wrong: [m * (k + 1), m * (k - 1), m * k + 1]}; },
    div: list => () => { const m = pick(list), k = ri(2, 10); return {q: `${m * k} : ${m}`, a: k, cat: "Division", op: ":", wrong: [k + 1, k - 1, m]}; },
    dbl: () => { const n = ri(6, 25); return {q: `Det dobbelte af ${n}`, a: 2 * n, cat: "Fordobling og halvering", op: "×", wrong: [2 * n + 10, n + 2]}; },
    half: () => { const n = 2 * ri(4, 20); return {q: `Halvdelen af ${n}`, a: n / 2, cat: "Fordobling og halvering", op: ":", wrong: [n / 2 + 10, n / 2 - 1]}; },
    boxAdd: () => { const b = ri(12, 48), s = b + ri(11, 49); return {q: `□ + ${b} = ${s}`, a: s - b, cat: "Ligninger", op: "−", wrong: [s + b, s - b + 1, s - b - 10]}; },
    boxMul: () => { const m = ri(3, 9), k = ri(3, 12); return {q: `${m} × □ = ${m * k}`, a: k, cat: "Ligninger", op: ":", wrong: [k + 1, m * k - m, k - 1]}; },
    fracOf: hard => () => {
      const fr = hard ? pick([[3, 4], [2, 3], [2, 5], [3, 10], [3, 5]]) : pick([[1, 2], [1, 4], [1, 3], [1, 5], [1, 10]]);
      const n = fr[1] * ri(2, 12);
      return {q: `${fr[0]}/${fr[1]} af ${n}`, a: n / fr[1] * fr[0], cat: "Brøker", op: ":", wrong: [n / fr[1], n - n / fr[1] * fr[0], n / fr[1] * fr[0] + fr[0]].filter(x => x > 0)};
    },
    decMul: () => { const a = pick([0.5, 2.5, 1.5, 0.2]), b = a === 0.2 ? 5 * ri(2, 9) : 2 * ri(3, 12); return {q: `${fmt(a)} × ${b}`, a: r3(a * b), cat: "Decimaltal", op: "×", wrong: [r3(a * b * 10), r3(a * b + 1), r3(a * b - 0.5)].filter(x => x > 0)}; },
    pct: () => { const p = pick([10, 50]); const n = p === 10 ? 10 * ri(2, 20) : 10 * ri(2, 20); return {q: `${p} % af ${n}`, a: n * p / 100, cat: "Procent", op: "×", wrong: [n * p / 100 + (p === 10 ? 1 : 2), n / 10 === n * p / 100 ? n / 4 : n / 10, n - n * p / 100].filter(x => x > 0)}; },
    pct2: () => { const p = pick([25, 75, 20]); const n = p === 20 ? 10 * ri(2, 10) : 4 * ri(2, 10); return {q: `${p} % af ${n}`, a: n * p / 100, cat: "Procent", op: "×", wrong: [n * p / 100 + 5, n / 10, n - n * p / 100].filter(x => x > 0)}; },
    negAdd: () => { const a = ri(2, 9), b = ri(a + 1, 15); return pick([
      {q: `−${a} + ${b}`, a: b - a, cat: "Negative tal", op: "+", wrong: [-(b - a), a + b]},
      {q: `${a} − ${b}`, a: a - b, cat: "Negative tal", op: "−", wrong: [b - a, a + b]}]); },
    negMul: () => { const a = ri(2, 9), b = ri(2, 9); return pick([
      {q: `−${a} × ${b}`, a: -a * b, cat: "Negative tal", op: "×", wrong: [a * b, -a * b - a]},
      {q: `−${a} − ${b}`, a: -a - b, cat: "Negative tal", op: "−", wrong: [b - a === 0 ? a + b : b - a, a + b]}]); },
    /* lette generatorer til 2.-3. klasse (dec. 2026: 9-årige fandt de gamle for svære i løb) */
    dblSmall: () => { const n = ri(1, 10); return {q: `Det dobbelte af ${n}`, a: 2 * n, cat: "Fordobling og halvering", op: "×", wrong: [2 * n + 1, n + 2, 2 * n - 2].filter(x => x > 0)}; },
    halfSmall: () => { const n = 2 * ri(1, 10); return {q: `Halvdelen af ${n}`, a: n / 2, cat: "Fordobling og halvering", op: ":", wrong: [n / 2 + 1, n - 2, n / 2 - 1].filter(x => x > 0)}; },
    addNoCarry: () => { const e = ri(1, 7), b = ri(1, 9 - e); return {q: `${10 + e} + ${b}`, a: 10 + e + b, cat: "Plus og minus", op: "+", wrong: [e + b, 10 + e + b + 1, 10 + e + b - 1]}; },
    subNoCarry: () => { const e = ri(3, 9), b = ri(1, e); return {q: `${10 + e} − ${b}`, a: 10 + e - b, cat: "Plus og minus", op: "−", wrong: [e - b || 10 + e - b + 2, 10 + e - b + 1, 10 + e - b - 1].filter(x => x > 0)}; },
    plTens: () => { const t = ri(1, 8), e = ri(1, 9); return pick([
      {q: `${10 * t} + ${e}`, a: 10 * t + e, cat: "Tiere og enere", op: "+", wrong: [10 * e + t, 10 * t + e + 10, t + e]},
      {q: `${10 * t + e} − ${e}`, a: 10 * t, cat: "Tiere og enere", op: "−", wrong: [10 * t + 10, 10 * t + e - 1, 10 * (t - 1) || 10 * t + 1]}]); },
    tabEasy: list => () => { const m = pick(list), k = ri(1, 6); return {q: `${m} × ${k}`, a: m * k, cat: "Gangetabeller", op: "×", wrong: [m * (k + 1), m * k + 1, m + k]}; },
    /* parametriske generatorer: bruges til banernes tre trin (let → midt → svært) */
    addUnder: max => () => { const a = ri(1, max - 1), b = ri(1, max - a); return {q: `${a} + ${b}`, a: a + b, cat: "Plus og minus", op: "+"}; },
    subUnder: max => () => { const a = ri(2, max), b = ri(1, a - 1); return {q: `${a} − ${b}`, a: a - b, cat: "Plus og minus", op: "−"}; },
    friendTo: n => () => { const b = ri(1, n - 1); return {q: `□ + ${b} = ${n}`, a: n - b, cat: n === 10 ? "Tiervenner" : n === 5 ? "Femmervenner" : "Venner", op: "+", wrong: [b, n - b + 1, n - b - 1].filter(x => x >= 0)}; },
    tenPlus: () => { const b = ri(1, 9); return {q: `10 + ${b}`, a: 10 + b, cat: "Tiere og enere", op: "+", wrong: [b, 10 + b + 1, 10 + b - 1]}; },
    tensOnes: () => { const t = ri(1, 9), e = ri(1, 9); return {q: `${10 * t} + ${e}`, a: 10 * t + e, cat: "Tiere og enere", op: "+", wrong: [10 * e + t, 10 * t + e + 10, t + e]}; },
    dblR: (lo, hi) => () => { const n = ri(lo, hi); return {q: `Det dobbelte af ${n}`, a: 2 * n, cat: "Fordobling og halvering", op: "×", wrong: [2 * n + 1, n + 2, 2 * n - 2].filter(x => x > 0)}; },
    halfR: (lo, hi) => () => { const n = 2 * ri(lo, hi); return {q: `Halvdelen af ${n}`, a: n / 2, cat: "Fordobling og halvering", op: ":", wrong: [n / 2 + 1, n - 2, n / 2 - 1].filter(x => x > 0)}; },
    tabR: (list, lo, hi) => () => { const m = pick(list), k = ri(lo, hi); return {q: `${m} × ${k}`, a: m * k, cat: "Gangetabeller", op: "×", wrong: [m * (k + 1), m * k + 1, m + k]}; },
    divR: (list, lo, hi) => () => { const m = pick(list), k = ri(lo, hi); return {q: `${m * k} : ${m}`, a: k, cat: "Division", op: ":", wrong: [k + 1, k - 1, m]}; },
    tensAdd: max => () => { const a = 10 * ri(1, max / 10 - 1), b = 10 * ri(1, max / 10 - a / 10); return {q: `${a} + ${b}`, a: a + b, cat: "Hele tiere", op: "+", wrong: [a + b + 10, a + b - 10]}; },
    tensSub: max => () => { const a = 10 * ri(2, max / 10), b = 10 * ri(1, a / 10 - 1); return {q: `${a} − ${b}`, a: a - b, cat: "Hele tiere", op: "−", wrong: [a - b + 10, a - b - 10]}; },
    add1d: carry => () => { const t = ri(1, 8), e = carry ? ri(3, 9) : ri(0, 7), b = carry ? ri(10 - e, 9) : ri(1, 9 - e); const a = 10 * t + e; return {q: `${a} + ${b}`, a: a + b, cat: "Plus og minus", op: "+", wrong: [a + b + 10, a + b - 1, a + b - 10]}; },
    sub1d: borrow => () => { const t = ri(1, 9), e = borrow ? ri(0, 7) : ri(2, 9), b = borrow ? ri(e + 1, 9) : ri(1, e); const a = 10 * t + e; return {q: `${a} − ${b}`, a: a - b, cat: "Plus og minus", op: "−", wrong: [a - b + 10, a - b + 1, a - b - 10].filter(x => x > 0)}; },
    missAdd20: () => { const sum = ri(11, 20), b = ri(2, sum - 2); return {q: `□ + ${b} = ${sum}`, a: sum - b, cat: "Plus og minus", op: "−", wrong: [sum + b, sum - b + 1, sum - b - 1].filter(x => x > 0)}; },
    missSub20: () => { const a = ri(11, 20), x = ri(2, 9); return {q: `${a} − □ = ${a - x}`, a: x, cat: "Plus og minus", op: "−", wrong: [x + 1, x - 1, a - x].filter(y => y > 0)}; },
    addTensTo: () => { const t = ri(1, 6), e = ri(1, 9), b = 10 * ri(1, 8 - t); const a = 10 * t + e; return {q: `${a} + ${b}`, a: a + b, cat: "Tocifrede tal", op: "+", wrong: [a + b / 10, a + b + 10, a + b - 1]}; },
    friend100: () => { const b = 10 * ri(1, 9); return {q: `□ + ${b} = 100`, a: 100 - b, cat: "Venner til 100", op: "+", wrong: [b, 110 - b, 90 - b].filter(x => x >= 0)}; },
    tensCross: () => { const a = 10 * ri(5, 9), b = 10 * ri(2, 9); return pick([
      {q: `${a} + ${b}`, a: a + b, cat: "Hele tiere", op: "+", wrong: [a + b + 10, a + b - 10, a + b - 20]},
      {q: `${a + b} − ${b}`, a, cat: "Hele tiere", op: "−", wrong: [a + 10, a - 10, a + 20]}]); },
    hundTens: () => { const h = ri(1, 8), t = ri(0, 7), b = 10 * ri(1, 9 - t); const a = 100 * h + 10 * t; return {q: `${a} + ${b}`, a: a + b, cat: "Hele hundreder", op: "+", wrong: [a + b + 100, a + b + 10, a + b - 10]}; },
    square: () => { const k = ri(3, 12); return {q: `${k}²`, a: k * k, cat: "Potenser", op: "×", wrong: [2 * k, k * k + k, (k - 1) * (k - 1)]}; },
  };

  function distractors(a, wrong, allowNeg) {
    const isDec = Math.round(a) !== a;
    const step = isDec ? [0.1, 1, 0.5, 0.2] : Math.abs(a) >= 30 ? [1, 10, 2, 5] : [1, 2, 3];
    const pool = [];
    (wrong || []).forEach(w => pool.push(r3(w)));
    shuffle(step.slice()).forEach(s => { pool.push(r3(a + s)); pool.push(r3(a - s)); });
    const out = [];
    for (const w of pool) {
      if (out.length === 2) break;
      if (w === a || out.includes(w) || !isFinite(w)) continue;
      if (!allowNeg && w < 0) continue;
      if (fmt(w) === fmt(a)) continue;
      out.push(w);
    }
    return out;
  }

  function facitGate(gen) {
    return () => {
      const o = gen();
      const ds = distractors(o.a, shuffle((o.wrong || []).slice()), o.a < 0 || o.cat === "Negative tal");
      const vals = shuffle([o.a, ...ds]);
      const labels = vals.map(fmt);
      const correct = vals.indexOf(o.a);
      const box = o.q.includes("□");
      const right = box ? `□ = ${fmt(o.a)}, fordi ${o.q.replace("□", fmt(o.a))}` : `${o.q} = ${fmt(o.a)}`;
      return {kind: "facit", cat: o.cat, op: o.op, q: o.q, prompt: box ? `Hvad står der i □? ${o.q}` : `Regn: ${o.q}`, sign: box ? o.q : `${o.q} = ?`, labels, correct, right,
        wrong: i => `Ikke ${labels[i]}. ${right}`};
    };
  }

  /* ---------- REGEL: løb gennem tallet, der passer til reglen ---------- */
  function ruleGate(rule) {
    return () => {
      const {yes, no} = rule.make();
      const vals = shuffle([yes, ...no]);
      const labels = vals.map(v => rule.label ? rule.label(v) : fmt(v));
      const correct = vals.indexOf(yes);
      return {kind: "regel", cat: rule.cat, prompt: rule.prompt, sign: rule.sign, labels, correct, right: rule.why(yes),
        wrong: i => `${rule.why(vals[i])}. ${rule.why(yes)}`};
    };
  }
  const two = (yes, gen, ok) => { const s = new Set(); let g = 0; while (s.size < 2 && g++ < 200) { const n = gen(); if (n !== yes && ok(n)) s.add(n); } return [...s]; };

  const R = {
    even: () => ({cat: "Lige og ulige", prompt: "Løb gennem det LIGE tal", sign: "lige tal",
      make: () => { const y = 2 * ri(1, 10); return {yes: y, no: two(y, () => ri(1, 19), n => n % 2 === 1)}; },
      why: n => n % 2 === 0 ? `${n} er lige (ender på 0, 2, 4, 6 eller 8)` : `${n} er ulige`}),
    odd: () => ({cat: "Lige og ulige", prompt: "Løb gennem det ULIGE tal", sign: "ulige tal",
      make: () => { const y = 2 * ri(1, 9) + 1; return {yes: y, no: two(y, () => ri(2, 20), n => n % 2 === 0)}; },
      why: n => n % 2 === 1 ? `${n} er ulige (ender på 1, 3, 5, 7 eller 9)` : `${n} er lige`}),
    greater: () => { const X = pick([5, 8, 10]); return {cat: "Talforståelse", prompt: `Løb gennem tallet, der er STØRRE end ${X}`, sign: `større end ${X}`,
      make: () => { const y = ri(X + 1, X + 6); return {yes: y, no: two(y, () => ri(Math.max(1, X - 5), X), n => n <= X)}; },
      why: n => n > X ? `${n} er større end ${X}` : n === X ? `${n} er lig med ${X} – ikke større` : `${n} er mindre end ${X}`}; },
    table: m => ({cat: "Gangetabeller", prompt: m <= 10 ? `Løb gennem tallet i ${m}-tabellen` : `Løb gennem tallet, der kan deles med ${m}`,
      sign: m <= 10 ? `${m}-tabellen` : `kan deles med ${m}`,
      make: () => { const k = ri(2, m <= 10 ? 10 : 8), y = m * k; return {yes: y, no: two(y, () => y + pick([-3, -2, -1, 1, 2, 3, Math.ceil(m / 2)]), n => n > 0 && n % m !== 0)}; },
      why: n => n % m === 0 ? `${n} = ${m} × ${n / m}` : `${n} er ikke i ${m}-tabellen (${m} × ${Math.floor(n / m)} = ${m * Math.floor(n / m)})`}),
    round: () => { const T = 10 * ri(3, 9); return {cat: "Afrunding", prompt: `Løb gennem tallet, der runder til ${T}`, sign: `runder til ${T}`,
      make: () => { const y = ri(T - 5, T + 4); return {yes: y, no: two(y, () => pick([ri(T - 9, T - 6), ri(T + 5, T + 8)]), n => Math.round(n / 10) * 10 !== T)}; },
      why: n => `${n} runder til ${Math.round(n / 10) * 10}`}; },
    prime: () => ({cat: "Primtal", prompt: "Løb gennem PRIMTALLET", sign: "primtal",
      make: () => { const y = pick([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]); const c = shuffle([4, 6, 8, 9, 10, 12, 14, 15, 21, 25, 27]); return {yes: y, no: c.slice(0, 2)}; },
      why: n => { for (let f = 2; f * f <= n; f++) if (n % f === 0) return `${n} = ${f} × ${n / f}, så det er ikke et primtal`; return `${n} kan kun deles med 1 og sig selv – et primtal`; }}),
    square: () => ({cat: "Potenser", prompt: "Løb gennem KVADRATTALLET", sign: "kvadrattal",
      make: () => { const k = ri(3, 12), y = k * k; return {yes: y, no: two(y, () => y + pick([-3, -2, -1, 1, 2, 3, k]), n => Math.round(Math.sqrt(n)) ** 2 !== n)}; },
      why: n => Math.round(Math.sqrt(n)) ** 2 === n ? `${n} = ${Math.sqrt(n)} × ${Math.sqrt(n)}` : `${n} er ikke et tal gange sig selv`}),
    big2: () => ({cat: "Talforståelse", prompt: "Løb gennem det STØRSTE tal", sign: "største tal",
      make: () => { const a = ri(1, 9), b = ri(1, 9); const set = new Set([10 * a + b, 10 * b + a, 10 * a + a, 10 * b + b, 10 * a + b + 1]); const arr = shuffle([...set]).slice(0, 3);
        if (arr.length < 3) { const s2 = new Set(arr); while (s2.size < 3) s2.add(ri(11, 99)); arr.splice(0, 3, ...s2); }
        const y = Math.max(...arr); return {yes: y, no: arr.filter(n => n !== y)}; },
      why: n => `${n} er ikke det største – se på tierne først`}),
    bigDec: () => ({cat: "Decimaltal", prompt: "Løb gennem det STØRSTE tal", sign: "største tal",
      make: () => { let v; do { const d = ri(2, 8); v = shuffle([d / 10, r3((d * 10 + pick([-1, 1]) * ri(1, 9)) / 100), r3((d + pick([-1, 1])) / 10)]); } while (new Set(v).size < 3);
        const y = Math.max(...v); return {yes: y, no: v.filter(n => n !== y)}; },
      why: n => `${fmt(n)} = ${fmt(n).padEnd(5, "0")}`}),
    bigFrac: () => { const sets = [[[1, 2], [1, 3], [1, 4]], [[2, 3], [1, 2], [3, 5]], [[3, 4], [2, 3], [4, 5]], [[1, 5], [1, 10], [1, 4]], [[3, 8], [1, 2], [2, 5]]];
      return {cat: "Brøker", prompt: "Løb gennem den STØRSTE brøk", sign: "største brøk", label: v => v.l,
        make: () => { const s = pick(sets).map(f => ({l: `${f[0]}/${f[1]}`, v: f[0] / f[1]})); const y = s.reduce((m, x) => x.v > m.v ? x : m); return {yes: y, no: s.filter(x => x !== y)}; },
        why: x => `${x.l} ≈ ${fmt(Math.round(x.v * 100) / 100)}`}; },
    smallNeg: () => ({cat: "Negative tal", prompt: "Løb gennem det MINDSTE tal", sign: "mindste tal",
      make: () => { const s = new Set(); while (s.size < 3) s.add(ri(-9, 9)); const v = [...s]; if (!v.some(n => n < 0)) v[0] = -ri(1, 9); const u = [...new Set(v)]; while (u.length < 3) { const n = ri(-9, 9); if (!u.includes(n)) u.push(n); }
        const y = Math.min(...u); return {yes: y, no: u.filter(n => n !== y)}; },
      why: n => `${fmt(n)} ligger ${n < 0 ? "til venstre for 0" : "til højre for 0"} på tallinjen`}),
  };

  /* ---------- TEMAER pr. niveau ---------- */
  const T = (navn, kind, gen) => ({navn, kind, gen});
  const FT = (navn, g) => T(navn, "facit", facitGate(g));
  const RT = (navn, r) => T(navn, "regel", ruleGate(r));
  const RD = (navn, mk) => T(navn, "regel", () => ruleGate(mk())());   // ny regel hver port (fx skiftende tabel)
  /* Kalibreret til HOVEDREGNING på ca. 5 sek. mens man løber – et trin under det, eleverne kan regne skriftligt.
     Kilde: Fælles Mål matematik (uvm.dk) – tocifret plus/minus efter 2. kl., begyndende division efter 3. kl., alle fire regningsarter efter 6. kl. */
  const LEVELS = {
    1: () => [FT("Plus til 10", F.add10), FT("Minus fra 10", F.sub10), RT("Lige tal", R.even()), RT("Ulige tal", R.odd()), RT("Større end", R.greater())],
    2: () => [FT("Plus til 20", F.add20), FT("Minus til 20", F.sub20), FT("Tiervenner", F.tenFriend), FT("2- og 10-tabellen", F.tab([2, 10])), RT("Største tal", R.big2()), RT("Lige tal", R.even())],
    3: () => [FT("Hele tiere", pick([F.addTens, F.subTens])), FT("Plus og minus", pick([F.addSmall, F.subSmall])), FT("2-, 5- og 10-tabellen", F.tab([2, 5, 10])), FT("Dobbelt og halvt", pick([F.dbl, F.half])), RT("5-tabellen", R.table(5))],
    4: () => [FT("Gangetabeller", F.tab([2, 3, 4, 5, 10])), FT("Division", F.div([2, 5, 10])), FT("Tocifrede tal", pick([F.add2d, F.sub2d])), RD("Tabellen", () => R.table(pick([3, 4]))), RT("Afrunding", R.round())],
    5: () => [FT("Store gangetabeller", F.tab([6, 7, 8, 9])), FT("Division", F.div([3, 4, 6, 7, 8, 9])), FT("Hele hundreder", F.hundreds), FT("Brøkdele", F.fracOf(false)), RD("Tabellen", () => R.table(pick([6, 7, 8, 9])))],
    6: () => [FT("Gange med større tal", F.mulSmall), FT("Procent", F.pct), FT("Decimaltal", F.decHalf), FT("Find tallet i kassen", F.boxAdd), RT("Decimaltal", R.bigDec()), RT("Primtal", R.prime()), RT("Under nul", R.smallNeg())],
    7: () => [FT("Negative tal", pick([F.negAdd, F.negMul])), FT("Ligninger", F.boxMul), FT("Kvadrattal", F.square), FT("Procent", F.pct2), FT("Brøkdele", F.fracOf(true)), FT("Decimaltal gange", F.decMul), RT("Kvadrattal", R.square()), RT("Brøker", R.bigFrac())],
  };
  // Questens opgaver: facit-generatorer pr. niveau (skrives som svar, så samme sværhed som portene)
  const QUEST = {
    1: [F.add10, F.sub10], 2: [F.add20, F.sub20, F.tenFriend, F.tab([2, 10])], 3: [F.addTens, F.subTens, F.addSmall, F.subSmall, F.tab([2, 5, 10]), F.dbl, F.half],
    4: [F.tab([2, 3, 4, 5, 10]), F.div([2, 5, 10]), F.add2d, F.sub2d], 5: [F.tab([6, 7, 8, 9]), F.div([3, 4, 6, 7, 8, 9]), F.hundreds, F.fracOf(false)],
    6: [F.mulSmall, F.pct, F.decHalf, F.boxAdd, F.tab([3, 4, 6, 7, 8, 9])], 7: [F.negAdd, F.negMul, F.boxMul, F.square, F.pct2, F.fracOf(true), F.decMul],
  };
  /* ---------- BANER pr. klassetrin: 2-3 min fra A til B, ét bestemt emne pr. bane ----------
     Kalibreret ét trin under klassetrinnets skriftlige niveau, fordi man regner i hovedet, mens man løber.
     Rækkefølgen følger Fælles Mål (tal og algebra): plus/minus til 20 → tiere og enere → små gangetabeller → division → hundreder og brøkdele. */
  /* B(navn, verden, trin1, trin2, trin3): porte 1-4 = trin 1 (opvarmning), 5-8 = trin 2, 9-12 = trin 3 (banens svære del).
     themes = alle trin samlet (bruges til regnetegn); questen ved målet bruger trin 3. */
  const B = (navn, world, t1, t2, t3) => { const trin = [t1, t2 || t1, t3 || t2 || t1]; return {navn, world, trin, themes: [...new Set(trin.flat())]}; };
  const KLASSER = {
    2: {navn: "2. klasse", baner: [
      B("Plus til 10", 0, [FT("Plus til 5", F.addUnder(5))], [FT("Plus til 8", F.addUnder(8))], [FT("Plus til 10", F.add10)]),
      B("Minus fra 10", 1, [FT("Minus fra 5", F.subUnder(5))], [FT("Minus fra 8", F.subUnder(8))], [FT("Minus fra 10", F.sub10)]),
      B("Tiervenner", 2, [FT("Femmervenner", F.friendTo(5))], [FT("Plus til 10", F.add10)], [FT("Tiervenner", F.tenFriend)]),
      B("Lige og ulige", 3, [RT("Lige tal", R.even())], [RT("Ulige tal", R.odd())], [RT("Lige tal", R.even()), RT("Ulige tal", R.odd())]),
      B("Det dobbelte", 4, [FT("Det dobbelte", F.dblR(1, 3))], [FT("Det dobbelte", F.dblR(1, 5))], [FT("Det dobbelte", F.dblR(4, 10))]),
      B("Plus over 10", 0, [FT("10 plus", F.tenPlus)], [FT("Plus over 10", F.addNoCarry)], [FT("Plus over 10", F.addNoCarry), FT("Over tieren", F.addUnder(15))]),
      B("Tiere og enere", 1, [FT("10 plus", F.tenPlus)], [FT("Tiere og enere", F.tensOnes)], [FT("Tiere og enere", F.plTens)]),
      B("Største tal", 2, [RD("Større end", () => R.greater())], [RT("Største tal", R.big2())], [RT("Største tal", R.big2()), RD("Større end", () => R.greater())]),
      B("2- og 10-tabellen", 3, [FT("10-tabellen", F.tabR([10], 1, 5))], [FT("2-tabellen", F.tabR([2], 1, 5))], [FT("2- og 10-tabellen", F.tabR([2, 10], 1, 10))]),
      B("Mesterbanen", 4, [FT("Plus til 10", F.add10), FT("Minus fra 10", F.sub10)], [FT("Tiervenner", F.tenFriend), FT("Det dobbelte", F.dblSmall)], [FT("Plus over 10", F.addNoCarry), FT("2- og 10-tabellen", F.tabR([2, 10], 1, 10))])]},
    3: {navn: "3. klasse", baner: [
      /* hævet dec. 2026 (Kims vurdering: for let): trin 3 er tocifret, tiergang, lån, tabeller og division */
      B("Venner til 10, 20 og 100", 0, [FT("Tiervenner", F.tenFriend)], [FT("Venner til 20", F.friendTo(20))], [FT("Venner til 100", F.friend100)]),
      B("Plus over tieren", 1, [FT("Plus til 20", F.add20)], [FT("Find tallet", F.missAdd20)], [FT("Over tieren", F.add1d(true))]),
      B("Minus under tieren", 2, [FT("Minus til 20", F.sub20)], [FT("Find tallet", F.missSub20)], [FT("Under tieren", F.sub1d(true))]),
      B("Dobbelt og halvt", 3, [FT("Det dobbelte", F.dblR(5, 15)), FT("Halvdelen", F.halfR(5, 15))], [FT("Det dobbelte", F.dbl), FT("Halvdelen", F.half)], [FT("Det dobbelte", F.dblR(20, 50)), FT("Halvdelen", F.halfR(15, 50))]),
      B("Tocifrede tal", 4, [FT("Plus hele tiere", F.addTensTo)], [FT("Over tieren", F.add1d(true))], [FT("Tocifrede tal", F.add2d)]),
      B("Hele tiere", 0, [FT("Hele tiere", F.tensAdd(100)), FT("Hele tiere", F.tensSub(100))], [FT("Hele tiere", F.addTens), FT("Hele tiere", F.subTens)], [FT("Over 100", F.tensCross)]),
      B("Gange og dele", 1, [FT("2-, 5- og 10-tabellen", F.tabR([2, 5, 10], 2, 10))], [FT("Division", F.divR([2, 5, 10], 1, 10))], [FT("Gangetabeller", F.tab([2, 3, 4, 5, 10])), RD("Tabellen", () => R.table(pick([3, 4, 5])))]),
      B("Plus og minus over tieren", 2, [FT("Over tieren", F.add1d(true))], [FT("Under tieren", F.sub1d(true))], [FT("Over tieren", F.add1d(true)), FT("Under tieren", F.sub1d(true)), FT("Tocifrede tal", F.add2d)]),
      B("Tocifret minus", 3, [FT("Under tieren", F.sub1d(true))], [FT("Tocifrede tal", F.sub2d)], [FT("Tocifrede tal", F.sub2d), FT("Over 100", F.tensCross)]),
      B("Mesterbanen", 4, [FT("Over tieren", F.add1d(true)), FT("Under tieren", F.sub1d(true))], [FT("2-, 5- og 10-tabellen", F.tab([2, 5, 10])), FT("Division", F.divR([2, 5, 10], 2, 10))], [FT("Tocifrede tal", F.add2d), FT("Tocifrede tal", F.sub2d), FT("3- og 4-tabellen", F.tabR([3, 4], 2, 10))])]},
    4: {navn: "4. klasse", baner: [
      B("Plus og minus til 20", 0, [FT("Plus til 20", F.add20)], [FT("Minus til 20", F.sub20)], [FT("Find tallet", F.missAdd20), FT("Find tallet", F.missSub20)]),
      B("Hele tiere", 1, [FT("Hele tiere", F.tensAdd(100))], [FT("Hele tiere", F.tensSub(100))], [FT("Hele tiere", F.addTens), FT("Hele tiere", F.subTens)]),
      B("Plus og minus med enere", 2, [FT("Plus med enere", F.add1d(false)), FT("Minus med enere", F.sub1d(false))], [FT("Over tieren", F.add1d(true))], [FT("Under tieren", F.sub1d(true))]),
      B("2-, 5- og 10-tabellen", 3, [FT("2-, 5- og 10-tabellen", F.tabR([2, 5, 10], 1, 5))], [FT("2-, 5- og 10-tabellen", F.tabR([2, 5, 10], 2, 10))], [FT("2-, 5- og 10-tabellen", F.tab([2, 5, 10])), FT("Division", F.divR([2, 5, 10], 1, 5))]),
      B("3- og 4-tabellen", 4, [FT("3-tabellen", F.tabR([3], 1, 5))], [FT("3- og 4-tabellen", F.tabR([3, 4], 1, 7))], [FT("3- og 4-tabellen", F.tabR([3, 4], 2, 10)), RD("Tabellen", () => R.table(pick([3, 4])))]),
      B("Del med 2, 5 og 10", 0, [FT("Del med 10", F.divR([10], 1, 10))], [FT("Del med 2 og 5", F.divR([2, 5], 1, 6))], [FT("Division", F.divR([2, 5, 10], 2, 10))]),
      B("Dobbelt og halvt", 1, [FT("Det dobbelte", F.dblR(5, 15)), FT("Halvdelen", F.halfR(5, 15))], [FT("Det dobbelte", F.dbl), FT("Halvdelen", F.half)], [FT("Det dobbelte", F.dblR(20, 50)), FT("Halvdelen", F.halfR(15, 50))]),
      B("Afrunding", 2, [RT("Afrunding", R.round())]),
      B("Tocifrede tal", 3, [FT("Plus hele tiere", F.addTensTo)], [FT("Tocifrede tal", F.add2d)], [FT("Tocifrede tal", F.sub2d), FT("Tocifrede tal", F.add2d)]),
      B("Mesterbanen", 4, [FT("Gangetabeller", F.tabR([2, 3, 4, 5, 10], 1, 6))], [FT("Division", F.divR([2, 5, 10], 2, 10)), FT("Hele tiere", F.addTens)], [FT("Gangetabeller", F.tab([3, 4, 5])), FT("Tocifrede tal", F.add2d), FT("Tocifrede tal", F.sub2d)])]},
    5: {navn: "5. klasse", baner: [
      B("Gangetabeller 2-5", 0, [FT("2- og 3-tabellen", F.tabR([2, 3], 2, 10))], [FT("4- og 5-tabellen", F.tabR([4, 5], 2, 10))], [FT("Gangetabeller", F.tab([2, 3, 4, 5])), RD("Tabellen", () => R.table(pick([3, 4])))]),
      B("6- og 7-tabellen", 1, [FT("6-tabellen", F.tabR([6], 1, 10))], [FT("7-tabellen", F.tabR([7], 1, 10))], [FT("6- og 7-tabellen", F.tab([6, 7])), RD("Tabellen", () => R.table(pick([6, 7])))]),
      B("8- og 9-tabellen", 2, [FT("8-tabellen", F.tabR([8], 1, 10))], [FT("9-tabellen", F.tabR([9], 1, 10))], [FT("8- og 9-tabellen", F.tab([8, 9])), RD("Tabellen", () => R.table(pick([8, 9])))]),
      B("Division", 3, [FT("Division", F.divR([3, 4], 1, 6))], [FT("Division", F.divR([3, 4, 5, 6], 2, 10))], [FT("Division", F.div([6, 7, 8, 9]))]),
      B("Hele hundreder", 4, [FT("Hele hundreder", F.hundreds)], [FT("Hundreder og tiere", F.hundTens)], [FT("Hundreder og tiere", F.hundTens), FT("Tocifrede tal", F.add2d)]),
      B("Tocifrede tal", 0, [FT("Tocifrede tal", F.add2d)], [FT("Tocifrede tal", F.sub2d)], [FT("Tocifrede tal", F.add2d), FT("Tocifrede tal", F.sub2d), FT("Find tallet", F.boxAdd)]),
      B("Brøkdele", 1, [FT("Brøkdele", F.fracOf(false))], [FT("Brøkdele", F.fracOf(false))], [FT("Brøkdele", F.fracOf(true))]),
      B("Afrunding", 2, [RT("Afrunding", R.round())]),
      B("I tabellen?", 3, [RD("Tabellen", () => R.table(pick([6, 7])))], [RD("Tabellen", () => R.table(pick([8, 9])))], [RD("Tabellen", () => R.table(pick([6, 7, 8, 9])))]),
      B("Mesterbanen", 4, [FT("Store gangetabeller", F.tab([6, 7, 8, 9]))], [FT("Division", F.div([3, 4, 5, 6])), FT("Hele hundreder", F.hundTens)], [FT("Brøkdele", F.fracOf(true)), FT("Division", F.div([6, 7, 8, 9])), FT("Find tallet", F.boxAdd)])]},
  };
  // frit løb og flerspiller: niveauerne holdes inden for klassetrinnet (lavere end før)
  const LVRANGE = {2: [1, 1], 3: [2, 3], 4: [2, 3], 5: [3, 4]};
  const clampK = k => Math.max(2, Math.min(5, k | 0));
  const clampL = n => Math.max(1, Math.min(7, n | 0));
  function themes(lv) { return LEVELS[clampL(lv)](); }
  function ops(lv) { return [...new Set(QUEST[clampL(lv)].map(g => g().op))]; }
  // ops = indsamlede regnetegn, fx {"+":3,"×":5}; opgaver med de tegn vælges oftest
  function quest(lv, collected) {
    const gens = QUEST[clampL(lv)];
    const want = Object.keys(collected || {}).filter(k => collected[k] > 0);
    for (let i = 0; i < 12; i++) { const o = gens[Math.floor(Math.random() * gens.length)](); if (!want.length || want.includes(o.op) || i > 8) return o; }
    return gens[0]();
  }
  /* questen i en bane bruger banens egne emner (kun facit-opgaver, så de kan skrives) */
  function baneQuest(bane) { const f = (bane.trin ? bane.trin[2] : bane.themes).filter(t => t.kind === "facit").concat(bane.trin ? [] : []); if (!f.length) return baneQuestAll(bane); if (!f.length) return null; for (let i = 0; i < 20; i++) { const sp = pick(f).gen(); const a = OPG_A(sp); if (a != null) return {q: sp.q, a, cat: sp.cat, op: sp.op}; } return null; }
  function baneQuestAll(bane) { const f = bane.themes.filter(t => t.kind === "facit"); if (!f.length) return null; for (let i = 0; i < 20; i++) { const sp = pick(f).gen(); const a = OPG_A(sp); if (a != null) return {q: sp.q, a, cat: sp.cat, op: sp.op}; } return null; }
  function OPG_A(sp) { const v = parse(sp.labels[sp.correct]); return isNaN(v) ? null : v; }
  const baner = k => KLASSER[clampK(k)].baner;
  const lvRange = k => LVRANGE[clampK(k)];
  const api = {themes, quest, ops, parse, fmt, GRADE, KLASSER, baner, lvRange, baneQuest, _F: F, _R: R, _LEVELS: LEVELS, _QUEST: QUEST};
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.OPG = api;
})(typeof window !== "undefined" ? window : globalThis);
