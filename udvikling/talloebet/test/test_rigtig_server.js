/* Kører Talløbets flerspillerprotokol mod den RIGTIGE Supabase Realtime (ingen database, kun broadcast).
   node test_rigtig_server.js  – kræver @supabase/supabase-js@2.45.4 (NODE_PATH) og internet. */
const {createClient} = require("@supabase/supabase-js");
const URL = "https://atgbqpsfecvdxnnbkjlr.supabase.co", KEY = "sb_publishable_bL-h6Wm71eNQvtD1PavIlQ_z7U6CakZ";
const mk = () => createClient(URL, KEY, {auth: {persistSession: false}});
const code = "TEST" + Math.random().toString(36).slice(2, 6).toUpperCase();
const wait = ms => new Promise(r => setTimeout(r, ms));
const sub = ch => new Promise((res, rej) => { ch.subscribe(st => { if (st === "SUBSCRIBED") res(); if (st === "CHANNEL_ERROR" || st === "TIMED_OUT") rej(new Error(st)); }); });
let fails = 0; const check = (c, m) => { console.log((c ? "  ok  " : "  FEJL ") + m); if (!c) fails++; };
(async () => {
  // vært (som vaert.html)
  const host = mk(), got = {hello: [], sc: [], fin: []};
  const hMain = host.channel("talloebet-" + code, {config: {broadcast: {self: false}}});
  const hIn = host.channel("talloebet-" + code + "-ind", {config: {broadcast: {self: false}}});
  ["hello", "sc", "fin"].forEach(ev => hIn.on("broadcast", {event: ev}, m => got[ev].push(m.payload)));
  await sub(hMain); await sub(hIn);
  // to elever (som index.html): abonnerer på hovedkanalen, sender til -ind via REST uden at abonnere
  const kids = [];
  for (const name of ["Ida", "Malik"]) {
    const c = mk(), k = {name, id: Math.random().toString(36).slice(2, 10), msgs: []};
    k.main = c.channel("talloebet-" + code, {config: {broadcast: {self: false}}});
    ["roster", "start", "board", "end"].forEach(ev => k.main.on("broadcast", {event: ev}, m => k.msgs.push([ev, m.payload])));
    await sub(k.main);
    k.inCh = c.channel("talloebet-" + code + "-ind", {config: {broadcast: {self: false}}});
    k.res = await k.inCh.send({type: "broadcast", event: "hello", payload: {id: k.id, name}});
    kids.push(k);
  }
  await wait(1500);
  check(kids.every(k => k.res === "ok"), "REST-afsendelse uden abonnement giver 'ok' (" + kids.map(k => k.res) + ")");
  check(got.hello.length === 2, `værten modtager begge hello (${got.hello.map(h => h.name)})`);
  await hMain.send({type: "broadcast", event: "roster", payload: {mode: "klasse", players: got.hello}});
  await hMain.send({type: "broadcast", event: "start", payload: {seed: 42, durMs: 60000}});
  await wait(1200);
  check(kids.every(k => k.msgs.some(([e, p]) => e === "roster" && p.players.length === 2)), "begge elever modtager roster med 2 spillere");
  check(kids.every(k => k.msgs.some(([e, p]) => e === "start" && p.seed === 42)), "begge elever modtager start med samme seed");
  for (const k of kids) await k.inCh.send({type: "broadcast", event: "sc", payload: {id: k.id, name: k.name, score: k.name === "Ida" ? 30 : 10, r: 3, n: 4}});
  await kids[0].inCh.send({type: "broadcast", event: "fin", payload: {id: kids[0].id, name: "Ida", score: 30, r: 3, n: 4, stats: {"Gangetabeller": {r: 3, n: 4}}}});
  await wait(1500);
  check(got.sc.length === 2 && got.fin.length === 1 && got.fin[0].stats.Gangetabeller.n === 4, "værten modtager point (sc) og slutstatistik (fin)");
  await hMain.send({type: "broadcast", event: "board", payload: {list: [[kids[0].id, "Ida", 30], [kids[1].id, "Malik", 10]]}});
  await wait(1000);
  check(kids.every(k => k.msgs.some(([e]) => e === "board")), "eleverne modtager stillingen");
  check(kids.every(k => !k.msgs.some(([e]) => e === "sc" || e === "hello")), "eleverne modtager IKKE hinandens point (sparer kvote)");
  for (const c of [host]) await c.removeAllChannels(); for (const k of kids) { await k.main.unsubscribe(); }
  console.log(fails ? `${fails} FEJL` : "ALT OK (rigtig server)"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error("FEJL", e.message); process.exit(1); });
