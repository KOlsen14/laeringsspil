/* Mock af window.supabase til test af Tekstværkstedet (elevspil + lærerside) uden server.
   Som PostgREST: ukendte eller manglende parametre giver fejl. Tilfældig forsinkelse 20–150 ms.
   Testen læser window.__mock.calls / sigErr / tbl. */
(function () {
  /* Tekstværkstedets eget Supabase-projekt: præcis de signaturer, lead har oprettet ("påkrævede", "valgfrie") */
  const SIG = {
    student_login: ["p_code p_alias p_pin", ""],
    record_answer: ["p_token p_qid p_bane p_niveau p_correct p_secs p_context", ""],
    rv_gem_tekst: ["p_token p_bane p_opgave p_tekst p_markeringer", ""],
    create_class: ["p_name", "p_klassetrin"],
    teacher_add_students: ["p_class p_aliases p_pins", ""],
    teacher_reset_pin: ["p_student p_pin", ""],
    rv_hent_fremskridt: ["p_token", ""],
    rv_gem_fremskridt: ["p_token p_fremskridt", ""]
  };
  /* tabellernes kolonner – select/eq på andre kolonner giver fejl som i PostgREST */
  const COLS = {
    classes: "id teacher_id name join_code klassetrin created_at",
    students: "id class_id alias failed locked_until lvl hist created_at",
    answers: "id student_id class_id qid bane niveau correct secs context created_at",
    rv_tekster: "id student_id class_id bane opgave tekst markeringer created_at"
  };
  const sigOf = n => { const s = SIG[n]; if (!s) return null; const req = s[0].split(" ").filter(Boolean); return {req, all: req.concat(s[1].split(" ").filter(Boolean))}; };
  const now = () => Date.now();
  const tbl = {
    classes: [{id: "c1", name: "8.A", join_code: "482913", klassetrin: 8, created_at: "2026-12-01"}, {id: "c2", name: "7.B", join_code: "111222", klassetrin: 7, created_at: "2026-12-02"}],
    students: [], answers: [], rv_tekster: []
  };
  /* testdata til lærersiden: 6 elever i 8.A, svar i R1–R8 med forskellig sværhed + støj fra stavejagten */
  (() => {
    let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const hard = {R1: .85, R2: .5, R3: .7, R4: .45, R7: .9, R8: .75}, ctx = {R2: "hovedsætning-og", R4: "startkomma-at", R1: "punktum", R3: "slutkomma-da", R7: "navn", R8: "afsnit-tid"};
    tbl.students = ["Lynræv-17", "Stormugle-42", "Gnistlos-31", "Frostsæl-77", "Tordenørn-77", "Sneravn-13"].map((a, i) => ({id: "s" + i, class_id: "c1", alias: a, lvl: {R1: 2, R2: 1}, created_at: "2026-12-01"}));
    tbl.students.push({id: "x1", class_id: "c2", alias: "Andenklasse-1", lvl: {}, created_at: "2026-12-01"});
    tbl.students.forEach((st, i) => { if (st.class_id !== "c1") return; Object.entries(hard).forEach(([b, p]) => { for (let k = 0; k < 8; k++) { const c = r() < p + (i - 2.5) * .06; tbl.answers.push({student_id: st.id, class_id: "c1", bane: b, correct: c, qid: b + "-1-0" + (1 + k % 9), context: c ? "" : ctx[b], created_at: new Date(now() - r() * 20 * 864e5).toISOString()}); } }); });
    tbl.rv_tekster.push({id: "t1", student_id: "s1", class_id: "c1", bane: "R1", opgave: "Klubben har fået en ny boldmaskine. Skriv 2 sætninger.", tekst: "Boldmaskinen er sej, vi trænede længe. Den skyder hårdt.", markeringer: [{start: 17, slut: 18, "spørgsmål": "Kunne der stå punktum her? Begynder der en ny sætning?", ord: ",", valg: "rigtigt"}], created_at: new Date(now() - 864e5).toISOString()});
  })();
  /* fremskridt pr. elev; testen kan "flytte computer" ved at give window.__mockSeed = {fremskridt} før siden indlæses */
  const st = {calls: [], sigErr: [], deleted: [], lvl: {}, hist: {}, tbl, fremskridt: (window.__mockSeed && window.__mockSeed.fremskridt) || null};
  window.__mock = st;
  const ok = data => ({data, error: null}), err = message => ({data: null, error: {message}});
  function rpc(n, a) {
    switch (n) {
      case "student_login": return a.p_pin === "0000" ? err("P0001: Forkert kode") : ok({token: "tok", alias: "Lynræv-17", lvl: {}, hist: {}, klassetrin: 8});
      case "record_answer": {
        /* som serveren: sidste 5 svar pr. bane; ≥4 rigtige → op, ≤1 → ned */
        const b = a.p_bane; if (!/^R([1-9]|10)$/.test(b)) return err("ukendt bane");
        const h = st.hist[b] = (st.hist[b] || []).concat(a.p_correct ? 1 : 0).slice(-5); let l = st.lvl[b] || a.p_niveau || 1, msg = null;
        if (h.length >= 5) { const s = h.reduce((x, y) => x + y, 0); if (s >= 4 && l < 3) { l++; msg = "op"; } else if (s <= 1 && l > 1) { l--; msg = "ned"; } if (msg) st.hist[b] = []; }
        st.lvl[b] = l;
        tbl.answers.push({student_id: "s0", class_id: "c1", bane: b, correct: a.p_correct, qid: a.p_qid, context: a.p_context, created_at: new Date().toISOString()});
        return ok({lvl: l, msg});
      }
      case "rv_gem_tekst": if (!Array.isArray(a.p_markeringer)) return err("p_markeringer skal være en liste"); tbl.rv_tekster.push({id: "t" + (tbl.rv_tekster.length + 1), student_id: "s0", class_id: "c1", bane: a.p_bane, opgave: a.p_opgave, tekst: a.p_tekst, markeringer: a.p_markeringer, created_at: new Date().toISOString()}); return ok(null);
      case "create_class": { if (!String(a.p_name || "").trim()) return err("Navn mangler"); const kt = a.p_klassetrin == null ? 8 : a.p_klassetrin; if (![7, 8, 9].includes(kt)) return err("klassetrin 7-9"); const c = {id: "c" + (tbl.classes.length + 1) + "n", teacher_id: "t", name: a.p_name, join_code: String(100000 + Math.floor(Math.random() * 899999)), klassetrin: kt, created_at: new Date().toISOString()}; tbl.classes.push(c); return ok(Object.assign({}, c)); }
      case "teacher_add_students": {
        if (!Array.isArray(a.p_aliases) || !Array.isArray(a.p_pins) || a.p_aliases.length !== a.p_pins.length) return err("lister skal være lige lange");
        if (a.p_pins.some(p => !/^\d{4}$/.test(p))) return err("kode skal være 4 cifre");
        a.p_aliases.forEach((al, i) => tbl.students.push({id: "n" + tbl.students.length, class_id: a.p_class, alias: al, lvl: {}, hist: {}, created_at: new Date().toISOString(), _pin: a.p_pins[i]}));
        return ok(a.p_aliases.length);
      }
      case "teacher_reset_pin": { const x = tbl.students.find(q => q.id === a.p_student); if (!x || !/^\d{4}$/.test(a.p_pin)) return err("ukendt elev eller kode"); x._pin = a.p_pin; return ok(null); }
      case "rv_hent_fremskridt": return a.p_token !== "tok" ? err("Ugyldigt login") : ok(st.fremskridt ? JSON.parse(JSON.stringify(st.fremskridt)) : {});
      case "rv_gem_fremskridt": {
        const f = a.p_fremskridt; if (!f || typeof f !== "object" || Array.isArray(f)) return err("fremskridt skal være et objekt");
        if (JSON.stringify(f).length > 20000) return err("fremskridt er for stort");
        st.fremskridt = JSON.parse(JSON.stringify(f)); return ok({ok: true});
      }
      default: return err("PGRST202 ukendt rpc " + n);
    }
  }
  const chain = name => {
    const f = [], bad = [], cols = (COLS[name] || "").split(" ");
    const chk = k => { if (!cols.includes(k)) bad.push(k); };
    const o = {
      select(c) { o._sel = c; String(c || "*").split(",").map(x => x.trim()).filter(x => x && x !== "*").forEach(chk); return o; }, order(k, opt) { chk(k); o._o = [k, opt]; return o; }, limit() { return o; }, single() { return o; },
      eq(k, v) { chk(k); f.push(r => r[k] === v); return o; }, gte(k, v) { chk(k); f.push(r => r[k] >= v); return o; },
      range(a, b) { o._r = [a, b]; return o; }, delete() { o._del = true; return o; },
      then(res, rej) {
        return new Promise(r => setTimeout(r, 10 + Math.random() * 60)).then(() => {
          if (!COLS[name]) return {data: null, error: {message: "ukendt tabel " + name}};
          if (bad.length) { st.sigErr.push(name + ": ukendt kolonne " + bad.join(",")); return {data: null, error: {message: "column does not exist: " + bad.join(",")}}; }
          let all = tbl[name].filter(r => f.every(fn => fn(r)));
          if (o._del) {
            const ids = new Set(all.map(r => r.id)); tbl[name] = tbl[name].filter(r => !ids.has(r.id)); st.deleted.push([name, [...ids]]);
            /* som ON DELETE CASCADE */
            if (name === "classes") for (const t of ["students", "answers", "rv_tekster"]) tbl[t] = tbl[t].filter(r => !ids.has(r.class_id));
            if (name === "students") for (const t of ["answers", "rv_tekster"]) tbl[t] = tbl[t].filter(r => !ids.has(r.student_id));
            return {data: null, error: null};
          }
          if (o._r) all = all.slice(o._r[0], o._r[1] + 1);
          return {data: all.map(x => { const y = Object.assign({}, x); delete y._pin; return y; }), error: null};
        }).then(res, rej);
      }
    };
    return o;
  };
  window.supabase = {createClient() {
    return {
      rpc: (n, a) => new Promise(res => setTimeout(() => {
        st.calls.push([n, a]);
        const sig = sigOf(n);
        if (sig) {
          const keys = Object.keys(a || {}).filter(k => a[k] !== undefined);
          const bad = keys.filter(k => !sig.all.includes(k)), miss = sig.req.filter(k => !keys.includes(k));
          if (bad.length || miss.length) { st.sigErr.push(n + ": " + bad.concat(miss.map(m => "mangler " + m)).join(",")); return res(err("PGRST202 " + n)); }
        }
        res(rpc(n, a));
      }, 20 + Math.random() * 130)),
      from: chain,
      auth: {getSession: async () => ({data: {session: window.__mockNoSession ? null : {user: {id: "t"}}}}), signOut: async () => ({}), signInWithPassword: async () => ({data: {}, error: null}), signUp: async () => ({data: {}, error: null})}
    };
  }};
})();
