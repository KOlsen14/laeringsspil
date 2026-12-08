/* Mock af window.supabase til test af Stavejagten (elevspil + værtsskærm) uden server.
   Styres fra testen via window.__mock: open(), start(), jump(sek), emit(event, payload). */
/* Rigtige signaturer fra databasen (req = påkrævet, all = tilladte) */
const SIG = (() => { const d = {
  student_login: "p_code p_alias p_pin|", record_answer: "p_token p_qid p_bane p_niveau p_correct p_secs p_context|", save_points: "p_token p_safe p_arena|",
  game_join: "p_token|", game_state: "p_token p_game|", game_points: "p_token p_game p_delta p_reason|", game_steal: "p_token p_game p_target p_pct|",
  game_swap: "p_token p_game p_target|", game_decline: "p_token p_game p_from|", game_duel_submit: "p_token p_game p_duel p_other p_correct p_secs|p_other_bot_correct",
  game_duel_status: "p_token p_game p_duel|", game_arena_submit: "p_token p_game p_round p_correct p_secs|", game_arena_result: "p_token p_game p_round|",
  create_class: "p_name|", teacher_add_students: "p_class p_aliases p_pins|", teacher_reset_pin: "p_student p_pin|",
  host_create_game: "p_class p_bots|", host_state: "p_game|", host_start: "p_game|", host_end: "p_game|", host_kick: "p_game p_pid|",
  host_bot_points: "p_game p_pid p_delta|", host_bot_steal: "p_game p_bot p_target p_pct|", host_arena_bots: "p_game p_round p_pids p_correct|",
  host_settle_arena: "p_game p_round p_pct|"};
  const o = {}; for (const k in d) { const [r, opt] = d[k].split("|"); const req = r.split(" ").filter(Boolean); o[k] = {req, all: req.concat(opt.split(" ").filter(Boolean))}; } return o; })();
(function () {
  const now = () => Date.now();
  const st = {
    game: null, events: [], evId: 1, duels: {}, arena: {}, calls: [], sent: [], joinCalls: 0, statusPolls: {}, resultPolls: {},
    players: [
      {pid: "me", alias: "Lynræv-17", bot: false, points: 0},
      {pid: "p2", alias: "Stormugle-42", bot: false, points: 120},
      {pid: "p3", alias: "Gnistlos-31", bot: false, points: 40},
      {pid: "p4", alias: "Frostsæl-77", bot: false, points: 70},
      {pid: "b1", alias: "Computer-Ugle", bot: true, points: 60},
      {pid: "b2", alias: "Computer-Ræv", bot: true, points: 90}
    ]
  };
  const P = pid => st.players.find(p => p.pid === pid);
  /* som serveren: danske hændelsesnavne og kaldenavne (ikke pid); nej tak logges ikke */
  const SK = {steal: "stjal", bot_steal: "stjal", swap: "byttede", duel: "vandt duel", arena: "vandt arena"};
  const AL = x => { const p = x == null ? null : st.players.find(q => q.pid === x); return p ? p.alias : x; };
  const ev = (kind, actor, target, amount) => { if (kind === "decline") return; st.events.push({id: st.evId++, kind: SK[kind] || kind, actor: AL(actor), target: AL(target), amount}); };
  const state = () => ({game: st.game && Object.assign({}, st.game), now: new Date(now()).toISOString(), players: st.players.slice().sort((a, z) => z.points - a.points).map(p => Object.assign({}, p)), events: st.events.slice(-12).reverse()}); /* som _state: 12 nyeste, nyeste først */
  const listeners = [];
  const mkGame = status => ({id: "g1", status, spil_min: 10, runde_min: 5, started_at: null, ends_at: null, bots: 2, class_id: "c1"});
  window.__mock = {
    st,
    open() { st.game = mkGame("lobby"); },
    start() { st.game.status = "running"; st.game.started_at = new Date(now()).toISOString(); },
    at(sec) { st.game.started_at = new Date(now() - sec * 1000).toISOString(); },
    jump(sec) { st.game.started_at = new Date(Date.parse(st.game.started_at) - sec * 1000).toISOString(); },
    emit(event, payload) { listeners.filter(l => l.event === event).forEach(l => l.cb({payload})); },
    duelSettleAfter: 2
  };
  const ok = data => Promise.resolve({data, error: null});
  const err = message => Promise.resolve({data: null, error: {message}});
  function arenaGroup(round, pct) {
    const a = st.arena[round] || (st.arena[round] = {});
    const ids = ["me", "p2", "b1", "b2"];
    const mem = ids.map(pid => ({pid, alias: P(pid).alias, bot: P(pid).bot, correct: a[pid] ? a[pid].c : Math.floor(Math.random() * 6), secs: a[pid] ? a[pid].s : 20 + Math.random() * 20, lost: 0}));
    mem.sort((x, z) => z.correct - x.correct || x.secs - z.secs);
    const w = mem[0]; let pot = 0;
    for (const m of mem.slice(1)) { m.lost = Math.floor(P(m.pid).points * pct / 100); P(m.pid).points -= m.lost; pot += m.lost; }
    P(w.pid).points += pot; ev("arena", w.pid, null, pot);
    return {winner: w.pid, pot, members: mem};
  }
  const rpc = (n, a) => {
    st.calls.push([n, a]);
    const me = P("me");
    switch (n) {
      case "student_login": return a.p_pin === "0000" ? err("Forkert kode") : ok({token: "tok", alias: "Lynræv-17", safe: 0, arena: 0, lvl: {}, hist: {}, spil_min: 30, runde_min: 5});
      case "record_answer": return ok(null);
      case "save_points": return ok(null);
      case "game_join": st.joinCalls++; return ok({game: st.game && st.game.status !== "ended" ? Object.assign({}, st.game) : null, pid: "me", now: new Date(now()).toISOString()});
      case "game_state": if (!st.players.some(p => p.pid === "me")) return err("Du er ikke med i dette spil"); return ok(state());
      case "host_state": return ok(state());
      case "game_points": { const dd = Math.max(-500, Math.min(500, a.p_delta)); me.points = Math.max(0, me.points + dd); if (Math.abs(a.p_delta) >= 40) st.events.push({id: st.evId++, kind: (a.p_reason || "point").slice(0, 20), actor: me.alias, target: null, amount: a.p_delta}); return ok(me.points); }
      case "game_steal": { const t = P(a.p_target); const n2 = Math.floor(t.points * Math.max(5, Math.min(50, a.p_pct)) / 100); t.points -= n2; me.points += n2; ev("steal", "me", t.pid, n2); return ok(n2); }
      case "game_swap": { const t = P(a.p_target); if (t.points <= me.points) return err("Du kan kun bytte med en, der har flere point"); const x = t.points; t.points = me.points; me.points = x; ev("swap", "me", t.pid, x - t.points); return ok(x); }
      case "game_decline": { const amt = Math.min(5, me.points); P(a.p_from).points += amt; me.points -= amt; return ok(null); }
      case "game_duel_submit": {
        const o = P(a.p_other);
        const settle = (mc, oc) => { const winner = mc > oc ? "me" : oc > mc ? o.pid : null; let amount = 0; if (winner) { const loser = winner === "me" ? o : me; amount = Math.max(Math.min(5, loser.points), Math.floor(loser.points * .15)); loser.points -= amount; P(winner).points += amount; ev("duel", winner, loser.pid, amount); } return {settled: true, winner, amount}; };
        if (a.p_other_bot_correct != null) return ok(settle(a.p_correct, a.p_other_bot_correct));
        st.duels[a.p_duel] = {mine: a.p_correct, polls: 0, other: o.pid};
        return ok({settled: false});
      }
      case "game_duel_status": { const d = st.duels[a.p_duel]; if (!d) return ok({settled: false}); d.polls++; if (d.polls < window.__mock.duelSettleAfter) return ok({settled: false}); return ok({settled: true, a: "me", b: d.other, a_c: d.mine, b_c: 1}); }
      case "game_arena_submit": (st.arena[a.p_round] = st.arena[a.p_round] || {}).me = {c: a.p_correct, s: a.p_secs}; return ok(null);
      case "game_arena_result": { const k = a.p_round; st.resultPolls[k] = (st.resultPolls[k] || 0) + 1; if (st.resultPolls[k] < 2) return ok(null); const pct = k >= 2 ? 50 : 25; st.res = st.res || {}; if (window.__mock.arenaWithoutMe) return ok(window.__mock.arenaWithoutMe); return ok(st.res[k] || (st.res[k] = [arenaGroup(k, pct)])); }
      // vært
      case "host_create_game": st.game = mkGame("lobby"); return ok(state());
      case "host_start": st.game.status = "running"; st.game.started_at = new Date(now()).toISOString(); return ok(state());
      case "host_end": st.game.status = "ended"; return ok(null);
      case "host_kick": st.players = st.players.filter(p => p.pid !== a.p_pid); return ok(null);
      case "host_bot_points": P(a.p_pid).points = Math.max(0, P(a.p_pid).points + Math.max(-200, Math.min(200, a.p_delta))); return ok(null);
      case "host_bot_steal": { const t = P(a.p_target); const n2 = Math.floor(t.points * Math.max(5, Math.min(30, a.p_pct)) / 100); t.points -= n2; P(a.p_bot).points += n2; ev("bot_steal", a.p_bot, t.pid, n2); return ok(n2); }
      case "host_arena_bots": return ok(true);
      case "host_settle_arena": { st.res = st.res || {}; return ok(st.res[a.p_round] || (st.res[a.p_round] = [arenaGroup(a.p_round, a.p_pct)])); }
      default: return err("ukendt rpc " + n);
    }
  };
  const tbl = {classes: [{id: "c1", name: "8.A", join_code: "482913", spil_min: 10, runde_min: 5, created_at: "2026-12-01"}]};
  /* testdata til lærersidens opsamling: 6 elever, svar i 6 fejltyper med forskellig sværhed */
  (() => {
    let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const hard = {F11: .45, F5: .55, SPR: .62, F2: .78, STB: .9, F10: .7}, d = Date.now();
    tbl.students = ["Lynræv-17", "Stormugle-42", "Gnistlos-31", "Frostsæl-77", "Tordenørn-77", "Sneravn-13"].map((a, i) => ({id: "s" + i, alias: a, lvl: {F11: 1, F2: 2}, safe: 10 * i, arena: 5, created_at: "2026-12-01"}));
    tbl.answers = [];
    tbl.students.forEach((st, i) => Object.entries(hard).forEach(([b, p]) => { for (let k = 0; k < 8; k++) tbl.answers.push({student_id: st.id, bane: b, correct: r() < p + (i - 2.5) * .06, qid: b + "-0" + (1 + k % 9), created_at: new Date(d - r() * 20 * 864e5).toISOString()}); }));
  })();
  const chain = name => { const o = {select() { return o; }, eq() { return o; }, order() { return o; }, limit() { return o; }, gte() { return o; }, range(f, t) { o._r = [f, t]; return o; }, single() { return o; }, update() { return o; }, then(r) { const all = tbl[name] || []; return Promise.resolve({data: o._r ? all.slice(o._r[0], o._r[1] + 1) : all}).then(r); }}; return o; };
  window.supabase = {createClient() {
    return {
      rpc: (n, a) => new Promise(res => setTimeout(() => {
        /* som PostgREST: ukendte eller manglende parametre giver fejl */
        const sig = SIG[n];
        if (sig) {
          const keys = Object.keys(a || {}).filter(k => a[k] !== undefined);
          const bad = keys.filter(k => !sig.all.includes(k)), miss = sig.req.filter(k => !keys.includes(k));
          if (bad.length || miss.length) { window.__mock.sigErr = (window.__mock.sigErr || []).concat(n + ": " + bad.concat(miss.map(m => "mangler " + m)).join(",")); return res({data: null, error: {message: "PGRST202 " + n}}); }
        }
        rpc(n, a).then(res);
      }, 30)),
      from: chain,
      auth: {getSession: async () => ({data: {session: {user: {id: "t"}}}}), signOut: async () => ({}), signInWithPassword: async () => ({data: {}})},
      channel(name) {
        const ch = {name, on(type, filt, cb) { listeners.push({event: filt.event, cb}); return ch; }, subscribe() { return ch; }, send(m) { st.sent.push(m); return Promise.resolve("ok"); }};
        return ch;
      },
      removeChannel() {}
    };
  }};
})();
