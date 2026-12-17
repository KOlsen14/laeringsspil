/* Reviewerens EGEN mock af supabase-js v2 (UMD: window.supabase.createClient), skrevet ud fra supabase-js' API:
   - client.channel(name, {config:{broadcast:{self}}}) → RealtimeChannel med .on('broadcast',{event},cb), .subscribe(cb), .send({type,event,payload})
     send() før SUBSCRIBED går via REST (som supabase-js 2.x' _canPush()-fallback) – rækkefølgen kan så bytte om.
   - client.removeChannel(ch), client.rpc(fn, params) → {data, error}, client.from(t).select().order() → {data, error}
   - client.auth.getSession / signInWithPassword / signOut (persistSession som i supabase-js: localStorage, medmindre false)
   Selve netværket (levering, forsinkelse, tælling, RPC/DB) ligger i Node (harness.js) og nås via exposeBinding. */
(function () {
  "use strict";
  const CH = new Map();
  const PAGEID = Math.random().toString(36).slice(2, 8);
  let n = 0;
  window.__sbIn = batch => {
    for (const [uid, event, payload] of batch) {
      const c = CH.get(uid);
      if (!c || !c._joined) continue;
      for (const h of c._hs) if (h.event === event || h.event === "*") { try { h.cb({type: "broadcast", event, payload: JSON.parse(payload)}); } catch (e) { console.error("mock-cb", e); } }
    }
  };
  function createClient(url, key, opts) {
    const persist = !(opts && opts.auth && opts.auth.persistSession === false);
    let mem = null;
    const getSess = () => { if (!persist) return mem; try { return JSON.parse(localStorage.getItem("sb-mock-auth-token") || "null"); } catch (e) { return null; } };
    const setSess = s => { if (!persist) { mem = s; return; } if (s) localStorage.setItem("sb-mock-auth-token", JSON.stringify(s)); else localStorage.removeItem("sb-mock-auth-token"); };
    const client = {
      channel(name, o) {
        const self = !!(o && o.config && o.config.broadcast && o.config.broadcast.self);
        const uid = PAGEID + "-" + (++n);
        const ch = {
          topic: "realtime:" + name, _hs: [], _joined: false, _uid: uid, state: "closed",
          on(type, filter, cb) { if (type === "broadcast") ch._hs.push({event: filter && filter.event, cb}); return ch; },
          subscribe(cb) { ch.state = "joining"; window.__sbSub(uid, name, self).then(() => { ch._joined = true; ch.state = "joined"; cb && cb("SUBSCRIBED"); }); return ch; },
          send(m) {
            if (!m || m.type !== "broadcast") return Promise.resolve("error");
            let s; try { s = JSON.stringify(m.payload); } catch (e) { return Promise.resolve("error"); }
            return window.__sbSend(uid, name, m.event, s, !ch._joined);
          },
          unsubscribe() { ch._joined = false; ch.state = "closed"; return window.__sbUnsub(uid).then(() => "ok"); }
        };
        CH.set(uid, ch);
        return ch;
      },
      removeChannel(ch) { if (ch) { ch._joined = false; CH.delete(ch._uid); window.__sbUnsub(ch._uid); } return Promise.resolve("ok"); },
      removeAllChannels() { for (const c of CH.values()) client.removeChannel(c); return Promise.resolve(["ok"]); },
      getChannels() { return [...CH.values()]; },
      rpc(fn, params) { return window.__sbRpc(fn, params === undefined ? {} : params, getSess()); },
      from(table) {
        const q = {table, cols: "*", ord: null,
          select(c) { q.cols = c; return q; }, order(c) { q.ord = c; return q; },
          then(res, rej) { return window.__sbFrom(q.table, q.cols, getSess()).then(res, rej); }};
        return q;
      },
      auth: {
        async getSession() { return {data: {session: getSess()}, error: null}; },
        async signInWithPassword({email, password}) {
          const r = await window.__sbAuth(email, password);
          if (r.error) return {data: {user: null, session: null}, error: r.error};
          setSess(r.session); return {data: {user: r.session.user, session: r.session}, error: null};
        },
        async signOut() { setSess(null); return {error: null}; },
        onAuthStateChange() { return {data: {subscription: {unsubscribe() {}}}}; }
      }
    };
    return client;
  }
  window.supabase = {createClient};
})();
