const test = require("node:test");
const assert = require("node:assert/strict");
const V = require("../voyage");
const {places,finale} = require("../island");

test("Alle opgaver kan løses med tegnmenuen, råtekster åbner ingen spor",()=>{
  for(const p of V.all){
    const raw=V.raw(p);
    assert.equal(V.check(p,raw).score,0,p.id);
    for(const text of [p.text,...p.variants||[]]){
      const a=V.tokens(text);
      assert.equal(V.join(a),text);
      assert.equal(V.check(p,a).solved,true);
      assert.equal(V.check(p,a).yellow,text.includes(", jeg stod")||text.includes(", vi "));
      assert.deepEqual(a.map(t=>t.word.toLowerCase()),raw.map(t=>t.word));
    }
  }
});
test("Startkomma og afsnit er nødvendige før udsendelse",()=>{
  for(const wrong of [finale.text.replace(", når"," når"),finale.text.replace(", at"," at"),finale.text.replace("\n\n"," ")]){
    const a=V.tokens(wrong);
    assert.equal(V.check(finale,a).solved,false);
    assert.match(V.hint(finale,a,false),/startkomma|afsnit/);
  }
});
test("Fire fund i alle 24 rækkefølger, også efter genindlæsning",()=>{
  function paths(list){
    return list.length?list.flatMap(p=>paths(list.filter(q=>q!==p)).map(rest=>[p,...rest])):[[]];
  }
  for(const route of paths(places)){
    let s=V.fresh();
    for(const [i,p] of route.entries()){
      Object.assign(s.areas[p.id],{found:true,opened:true,decoded:true,entry:p.answer});
      assert.equal(V.count(s),i);
      s.areas[p.id].a=V.tokens(p.text);
      s=V.restore(s);
      assert.equal(V.count(s),i+1);
      assert.equal(V.ready(s),false);
    }
    s.panel={boat:"Maja",glass:"nord",mast:"314",port:"22"};
    assert.equal(V.dialed(s),false);
    assert.deepEqual(V.restore(s).panel,s.panel);
    s.panel={boat:"Maja",glass:"nord",mast:"22",port:"314"};
    assert.ok(V.dialed(s));
    s.tuned=true;
    s.areas.light.a=V.tokens(finale.text);
    s.areas.light.opened=true;
    assert.ok(V.restore(s).areas.light.opened);
    assert.equal(V.ready(s),false);
  }
});
test("Noter med for få ord eller afsnit kan ikke gemmes som færdige",()=>{
  assert.equal(V.analyze(0,"A. B.").passed,false);
  assert.equal(V.analyze(2,"Vi så båden. Vi kaldte op. Vi hørte noget. De var i sikkerhed.").passed,false);
  const a=V.analyze(0,"maja er væk. Vi ved ikke hvorfor.");
  assert.equal(a.passed,true);
  assert.match(a.questions.join(" "),/stort/);
  assert.match(V.analyze(0,"Jeg tror at båden kommer. Vi venter her.").questions.join(" "),/startkomma/);
  assert.doesNotMatch(V.analyze(0,"Jeg prøver at vente. Vi bliver her.").questions.join(" "),/startkomma/);
});
test("Beskadigede data giver hverken spor eller sejr",()=>{
  const s=V.fresh();
  s.sent=true;
  s.areas.mast.a[0].word="<script>";
  s.areas.port=null;
  assert.equal(V.restore(s).sent,false);
  assert.equal(V.count(V.restore(s)),0);
});

test("Ældre gemte spil beholder hovedspor og får en startposition",()=>{
  const state=V.fresh(),p=places[0];
  Object.assign(state.areas[p.id],{found:true,opened:true,decoded:true,entry:p.answer,a:V.tokens(p.text)});
  delete state.player;
  delete state.clues;
  delete state.mystery;
  delete state.areas.cave;
  delete state.areas.hide;
  const restored=V.restore(state);
  assert.equal(V.count(restored),1);
  assert.deepEqual(restored.player,{x:50,y:71});
  assert.equal(V.unlocked(restored,require("../island").secrets[0]),false);
});

test("Hver hemmelighed kræver både et samtalespor og en korrekt hovedtekst i valgfri rækkefølge",()=>{
  for(const p of require("../island").secrets){
    const place=places.find(t=>t.id===p.needs);
    for(const conversationFirst of [true,false]){
      const s=V.fresh(),a=s.areas[place.id];
      const talk=()=>s.clues.push(p.id);
      const solve=()=>Object.assign(a,{found:true,opened:true,decoded:true,entry:place.answer,a:V.tokens(place.text)});
      (conversationFirst?talk:solve)();
      assert.equal(V.unlocked(V.restore(s),p),false);
      (conversationFirst?solve:talk)();
      assert.equal(V.unlocked(V.restore(s),p),true);
      s.mystery=true;
      assert.equal(V.restore(s).mystery,false);
      a.a=V.raw(place);
      assert.equal(V.unlocked(V.restore(s),p),false);
    }
  }
});
