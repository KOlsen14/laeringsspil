/* Falsk Supabase til Holdkampens test (Realtime broadcast + RPC + auth + classes), delt mellem faner via BroadcastChannel/localStorage.
   Som den rigtige server:
   - broadcast leveres KUN til kanaler, der har fået SUBSCRIBED, med 50–300 ms tilfældig forsinkelse.
     Over websocket (kanalen abonnerer) bevares rækkefølgen; via REST (send uden subscribe) kan rækkefølgen bytte om.
   - tælling som Supabase: 1 besked pr. afsendelse + 1 pr. modtager (window.__mock.count / .sendt / .modtaget).
   - RPC'er afviser ukendte/manglende parametre (PGRST202). rv_gem_highscore kræver en logget ind lærer.
   window.__mock.offline = true taber alle beskeder til og fra fanen (simuleret netværksudfald). */
(function () {
  const all = [];
  const st = window.__mock = {count: 0, sendt: 0, modtaget: 0, offline: false, calls: [], sigErr: [], resubscribe() { all.forEach(c => c._cb && c._joined && c._cb("SUBSCRIBED")); }};
  function channel(name, opts) {
    const self = !!(opts && opts.config && opts.config.broadcast && opts.config.broadcast.self);
    let bc = null; const hs = []; let lastAt = 0;
    const ch = {
      _joined: false, _cb: null, _name: name, _uid: Math.random().toString(36).slice(2),
      on(type, f, cb) { hs.push({f, cb}); return ch; },
      subscribe(cb) { ch._cb = cb; if (!bc) { bc = new BroadcastChannel("mock-" + name); bc.onmessage = modtag; } setTimeout(() => { ch._joined = true; cb && cb("SUBSCRIBED"); }, 40 + Math.random() * 60); return ch; },
      send(m) {
        if (m.type !== "broadcast") throw new Error("kun broadcast");
        if (st.offline) return Promise.resolve("ok");
        st.count++; st.sendt++;
        const ud = new BroadcastChannel("mock-" + name);
        ud.postMessage({event: m.event, payload: m.payload, rest: !ch._joined, from: ch._uid}); ud.close();
        if (self && ch._joined) deliver(m.event, m.payload);
        return Promise.resolve("ok");
      },
      _close() { ch._joined = false; if (bc) bc.close(); bc = null; }
    };
    function deliver(event, payload) { hs.filter(h => h.f.event === event).forEach(h => h.cb({event, payload})); }
    function modtag(e) {
      if (!ch._joined || st.offline || e.data.from === ch._uid) return;
      st.count++; st.modtaget++;
      const {event, payload, rest} = e.data;
      const d = 50 + Math.random() * 250;
      const at = rest ? Date.now() + d : Math.max(lastAt, Date.now() + d); if (!rest) lastAt = at;
      setTimeout(() => { if (ch._joined && !st.offline) deliver(event, JSON.parse(JSON.stringify(payload))); }, at - Date.now());
    }
    all.push(ch);
    return ch;
  }

  /* ---------- RPC ---------- */
  const SIG = {
    student_login: ["p_code p_alias p_pin", ""],
    record_answer: ["p_token p_qid p_bane p_niveau p_correct p_secs p_context", ""],
    rv_gem_highscore: ["p_kamp p_klassetrin p_hold", ""],
    rv_hent_highscore: ["", ""]
  };
  const HOLDNAVNE = ["Kommakrigerne", "Punktumpatruljen", "Spørgsmålsjægerne", "Afsnitsagenterne", "Tegnsætterne", "Ordvogterne", "Sætningssmedene", "Kommaklanen", "Udråbsulvene", "Kolonkommandoen", "Bindeordsbanden", "Navnenørderne"];
  const ls = (k, v) => { if (v === undefined) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } } localStorage.setItem(k, JSON.stringify(v)); };
  const authed = () => ls("__mock_auth") === true;
  const ok = data => ({data, error: null}), err = message => ({data: null, error: {message}});
  /* "denne uge" = siden mandag kl. 00 (dansk tid) – mocken bruger browserens tidszone */
  function mandag() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
  function rpc(n, a) {
    switch (n) {
      case "student_login": return a.p_pin === "0000" ? err("P0001: Forkert kode") : ok({token: "tok-" + a.p_alias, alias: a.p_alias, lvl: {}, hist: {}, klassetrin: 8});
      case "record_answer": {
        if (!/^tok-/.test(a.p_token)) return err("P0001: Ugyldigt login");
        if (!/^R([1-9]|10)$/.test(a.p_bane)) return err("ukendt bane");
        if (typeof a.p_correct !== "boolean" || ![1, 2, 3].includes(a.p_niveau)) return err("ugyldige værdier");
        const l = ls("__mock_answers") || []; l.push(a); ls("__mock_answers", l); return ok({lvl: a.p_niveau, msg: null});
      }
      case "rv_gem_highscore": {
        if (!authed()) return err("42501: Kun lærere kan gemme highscore");
        if (typeof a.p_kamp !== "string" || !a.p_kamp || a.p_kamp.length > 40) return err("P0001: ugyldig kamp");
        if (![7, 8, 9].includes(a.p_klassetrin)) return err("P0001: klassetrin 7-9");
        const h = a.p_hold;
        if (!Array.isArray(h) || !h.length || h.length > 12) return err("P0001: p_hold skal være en liste med 1-12 hold");
        for (const x of h) {
          if (!x || typeof x !== "object" || Object.keys(x).some(k => !["navn", "point", "laase"].includes(k))) return err("P0001: ukendt felt i p_hold");
          if (!HOLDNAVNE.includes(x.navn)) return err("P0001: ukendt holdnavn");
          if (!Number.isInteger(x.point) || x.point < 0 || x.point > 10000 || !Number.isInteger(x.laase) || x.laase < 0 || x.laase > 3) return err("P0001: ugyldige point");
        }
        const dato = new Date().toISOString();
        const l = (ls("__mock_hs") || []).filter(r => r.kamp !== a.p_kamp);   /* samme kamp gemt igen = erstat (idempotent) */
        h.forEach(x => l.push({kamp: a.p_kamp, navn: x.navn, klassetrin: a.p_klassetrin, point: x.point, laase: x.laase, dato}));
        ls("__mock_hs", l); return ok({ok: true});
      }
      case "rv_hent_highscore": {
        const l = (ls("__mock_hs") || []).slice().sort((x, y) => y.point - x.point || (x.dato < y.dato ? -1 : 1));
        const ud = r => ({navn: r.navn, klassetrin: r.klassetrin, point: r.point, dato: r.dato.slice(0, 10)});
        const m = mandag().toISOString();
        return ok({alle: l.slice(0, 20).map(ud), uge: l.filter(r => r.dato >= m).slice(0, 10).map(ud)});
      }
      default: return err("PGRST202 ukendt rpc " + n);
    }
  }
  const COLS = {classes: "id teacher_id name join_code klassetrin created_at"};
  const classes = [{id: "c1", name: "8.A", join_code: "482913", klassetrin: 8, created_at: "2026-12-01"}, {id: "c2", name: "7.B", join_code: "111222", klassetrin: 7, created_at: "2026-12-02"}];
  const from = name => {
    const bad = [], cols = (COLS[name] || "").split(" ");
    const o = {
      select(c) { String(c || "*").split(",").map(x => x.trim()).filter(x => x && x !== "*").forEach(k => { if (!cols.includes(k)) bad.push(k); }); return o; },
      order(k) { if (!cols.includes(k)) bad.push(k); return o; },
      then(res, rej) { return new Promise(r => setTimeout(r, 20 + Math.random() * 60)).then(() => {
        if (!COLS[name]) return {data: null, error: {message: "ukendt tabel"}};
        if (bad.length) { st.sigErr.push(name + ": " + bad.join(",")); return {data: null, error: {message: "column does not exist"}}; }
        return {data: authed() ? classes.map(x => Object.assign({}, x)) : [], error: null};
      }).then(res, rej); }
    };
    return o;
  };
  window.supabase = {createClient() {
    return {
      channel, removeChannel: ch => ch._close(), from,
      rpc: (n, a) => new Promise(res => setTimeout(() => {
        st.calls.push([n, a]);
        const s = SIG[n];
        if (s) {
          const req = s[0].split(" ").filter(Boolean), alle = req.concat(s[1].split(" ").filter(Boolean));
          const keys = Object.keys(a || {}).filter(k => a[k] !== undefined);
          const b = keys.filter(k => !alle.includes(k)), miss = req.filter(k => !keys.includes(k));
          if (b.length || miss.length) { st.sigErr.push(n + ": " + b.concat(miss.map(m => "mangler " + m)).join(",")); return res(err("PGRST202 " + n)); }
        }
        res(rpc(n, a || {}));
      }, 20 + Math.random() * 130)),
      auth: {
        getSession: async () => ({data: {session: authed() ? {user: {id: "t", email: "laerer@skole.dk"}} : null}}),
        signInWithPassword: async () => { ls("__mock_auth", true); return {data: {}, error: null}; },
        signOut: async () => { ls("__mock_auth", false); return {}; }
      }
    };
  }};
})();
