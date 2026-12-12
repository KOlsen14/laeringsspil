/* Falsk Supabase Realtime til test: broadcast + presence via BroadcastChannel mellem faner. */
(function () {
  function channel(name, opts) {
    const key = opts?.config?.presence?.key || Math.random().toString(36).slice(2);
    const self = !!opts?.config?.broadcast?.self;
    const bc = new BroadcastChannel("mock-" + name);
    const hs = {broadcast: [], presence: []}; const state = {}; let mine = null;
    const sync = () => hs.presence.forEach(h => h.cb());
    bc.onmessage = e => {
      const m = e.data;
      if (m.kind === "bc") hs.broadcast.filter(h => h.f.event === m.event).forEach(h => h.cb({event: m.event, payload: m.payload}));
      if (m.kind === "track") { const isNew = !state[m.key]; state[m.key] = [m.payload]; sync(); if (isNew && mine) bc.postMessage({kind: "track", key, payload: mine}); }
      if (m.kind === "hello" && mine) bc.postMessage({kind: "track", key, payload: mine});
      if (m.kind === "leave") { delete state[m.key]; sync(); }
    };
    const ch = {
      on(type, f, cb) { (hs[type] = hs[type] || []).push({f, cb}); return ch; },
      subscribe(cb) { setTimeout(() => { cb && cb("SUBSCRIBED"); bc.postMessage({kind: "hello"}); }, 30); return ch; },
      track(p) { mine = p; state[key] = [p]; bc.postMessage({kind: "track", key, payload: p}); sync(); return Promise.resolve("ok"); },
      presenceState() { return JSON.parse(JSON.stringify(state)); },
      send(m) { if (m.type !== "broadcast") throw new Error("kun broadcast"); bc.postMessage({kind: "bc", event: m.event, payload: m.payload}); if (self) hs.broadcast.filter(h => h.f.event === m.event).forEach(h => h.cb(m)); return Promise.resolve("ok"); },
      _close() { bc.postMessage({kind: "leave", key}); bc.close(); },
    };
    return ch;
  }
  window.supabase = {createClient: () => ({channel, removeChannel: ch => ch._close()})};
})();
