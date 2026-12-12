/* Falsk Supabase Realtime til test: broadcast via BroadcastChannel mellem faner.
   Som den rigtige server: beskeder leveres kun til kanaler, der har fået SUBSCRIBED, med 50–300 ms tilfældig
   forsinkelse (rækkefølgen kan bytte om). send() svarer "ok" (REST, når kanalen ikke abonnerer).
   window.__mock: {count} = beskeder talt som afsendelse + modtagere; resubscribe() affyrer SUBSCRIBED igen. */
(function () {
  const all = [];
  window.__mock = {count: 0, resubscribe() { all.forEach(c => c._cb && c._joined && c._cb("SUBSCRIBED")); }};
  function channel(name, opts) {
    const self = !!opts?.config?.broadcast?.self;
    const bc = new BroadcastChannel("mock-" + name);
    const hs = {broadcast: []}; let lastAt = 0;   // websocket: rækkefølgen bevares
    const ch = {
      _joined: false, _cb: null,
      on(type, f, cb) { (hs[type] = hs[type] || []).push({f, cb}); return ch; },
      subscribe(cb) { ch._cb = cb; setTimeout(() => { ch._joined = true; cb && cb("SUBSCRIBED"); }, 40); return ch; },
      send(m) {
        if (m.type !== "broadcast") throw new Error("kun broadcast");
        window.__mock.count++;
        bc.postMessage({event: m.event, payload: m.payload});
        if (self && ch._joined) deliver(m.event, m.payload);
        return Promise.resolve("ok");
      },
      _close() { ch._joined = false; bc.close(); },
    };
    function deliver(event, payload) { hs.broadcast.filter(h => h.f.event === event).forEach(h => h.cb({event, payload})); }
    bc.onmessage = e => { if (!ch._joined) return; window.__mock.count++; const {event, payload} = e.data; const at = Math.max(lastAt, Date.now() + 50 + Math.random() * 250); lastAt = at; setTimeout(() => { if (ch._joined) deliver(event, payload); }, at - Date.now()); };
    all.push(ch);
    return ch;
  }
  window.supabase = {createClient: () => ({channel, removeChannel: ch => ch._close()})};
})();
