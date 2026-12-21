const {test}=require("node:test");
const assert=require("node:assert/strict");
const C=require("../crew"),V=require("../voyage");
const pair={mode:"pair",names:["Falk","Sæl"],timed:["glass"]};
function solved(s,id){
  const p=V.all.find(p=>p.id===id);
  Object.assign(s.areas[id],{found:true,opened:true,decoded:true,a:V.tokens(p.text),entry:p.answer});
}
test("Forskellige spillere, par og spilformer holder lokale gemte spil adskilt",()=>{
  assert.equal(C.slot(pair),C.slot({...pair,names:[" falk ","SÆL"]}));
  assert.notEqual(C.slot(pair),C.slot({...pair,names:["Falk","Ugle"]}));
  assert.notEqual(C.slot(pair),C.slot({...pair,mode:"race",pair:true}));
  assert.notEqual(C.slot({mode:"race"}),C.slot({mode:"race",pair:true}));
  assert.deepEqual(C.fresh({mode:"race"}).config.timed,C.ids);
  assert.deepEqual(C.fresh({mode:"solo"}).config.timed,[]);
});
test("Rollebytte sker kun efter en ny løst bane, også når rækkefølgen ændres",()=>{
  const r=C.fresh(pair);
  C.start(r,"port",1);C.pause(r.stages.port,2);C.start(r,"boat",4);
  assert.deepEqual(C.roles(r),pair.names);
  assert.ok(C.finish(r,"boat",100));assert.equal(C.total(r),900);
  assert.equal(C.finish(r,"boat",101),false);
  assert.deepEqual(C.roles(r),["Sæl","Falk"]);
  const s=V.fresh();solved(s,"boat");
  const restored=C.restore(JSON.parse(JSON.stringify(r)),V.restore(s));
  assert.deepEqual(C.roles(restored),["Sæl","Falk"]);
  C.start(restored,"port",102);C.finish(restored,"port",900);
  assert.deepEqual(C.roles(restored),pair.names);
  assert.equal(C.total(restored),1800);
});
test("Kun tilvalgte ure tæller. Kortpause, genindlæsning og udløb bevarer tid og point",()=>{
  const r=C.fresh(pair);
  assert.equal(C.start(r,"boat",0).limit,0);
  const st=C.start(r,"glass",0);
  assert.equal(st.limit,420000);
  C.pause(st,210000);
  assert.equal(C.format(C.remaining(st,900000)),"3:30");
  const restored=C.restore(JSON.parse(JSON.stringify(r)),V.fresh());
  const same=C.start(restored,"glass",900000);
  assert.equal(C.points(same,900000).speed,50);
  assert.equal(C.remaining(same,1110000),0);
  assert.equal(C.format(C.remaining(same,1110010)),"0:00");
  assert.ok(C.finish(restored,"glass",1110010));
  assert.equal(same.result.speed,0);assert.equal(same.result.total,900);
});
test("Fejl har en afgrænset virkning, og point kan ikke hentes igen",()=>{
  const r=C.fresh(pair),st=C.start(r,"mast",1);
  [0,1,2].forEach(k=>C.miss(r,"mast",k));
  assert.deepEqual(C.points(st,3),{g:570,read:160,puzzle:80,speed:0,total:810});
  for(let i=0;i<30;i++)[0,1,2].forEach(k=>C.miss(r,"mast",k));
  C.finish(r,"mast",4);C.miss(r,"mast",1);
  assert.equal(C.total(r),300);
  C.start(r,"mast",500);C.finish(r,"mast",700);
  assert.equal(C.total(r),300);
});
test("Bedste point vinder før tid. Uden ur konkurrerer man i sin egen række",()=>{
  const records={};
  function replay(ms,n,timed=true){
    const r=C.fresh({...pair,timed:timed?["port"]:[]},records);
    C.start(r,"port",0);
    for(let i=0;i<n;i++)C.miss(r,"port",0);
    C.finish(r,"port",ms);
    return r.stages.port.result.best;
  }
  assert.equal(replay(100000,0),true);
  assert.equal(replay(1000,3),false);
  assert.equal(replay(99999,0),true);
  assert.equal(replay(200000,0,false),true);
  assert.equal(replay(100,0,false),false);
  assert.equal(records["port:fri"].total,900);
  assert.equal(records["port:ur"].ms,99999);
});
test("Hovedrekord er uafhængig af bonussteder og opdelt efter tidsvalg",()=>{
  const r=C.fresh(pair);
  for(const id of [...C.mainIds,"hide"]){C.start(r,id,0);C.finish(r,id,100);}
  assert.equal(C.total(r,true),r.records[C.seriesKey(r)].total);
  assert.equal(C.total(r)-C.total(r,true),900);
  assert.notEqual(C.seriesKey(r),C.seriesKey(C.fresh({})));
});
test("Tidligere beta beholder gennemførte spor uden opdigtede rekorder",()=>{
  const s=V.fresh();solved(s,"port");
  const r=C.restore(null,V.restore(s));
  assert.equal(r.stages.port.result.legacy,true);
  assert.equal(C.total(r),0);assert.deepEqual(r.records,{});
});
test("Den sidste rettelse i en tidlig gåde er en kladde indtil elevens tjek",()=>{
  const s=V.fresh(),r=C.fresh(pair);
  solved(s,"boat");
  s.areas.boat.pending=true;
  const st=C.start(r,"boat",0);C.pause(st,15500);
  const loaded=V.restore(s),run=C.restore(r,loaded);
  assert.equal(V.count(loaded),0);assert.equal(run.turn,0);
  assert.equal(run.stages.boat.result,null);
  loaded.areas.boat.pending=false;
  assert.equal(V.count(loaded),1);
  const recovered=C.restore(run,loaded);
  assert.equal(recovered.stages.boat.result.total,900);
  assert.equal(recovered.turn,1);
});
test("Forkerte gådesvar koster gådepoint, men ikke læsepoint",()=>{
  const r=C.fresh(pair),st=C.start(r,"port",0);
  C.miss(r,"port",2);C.finish(r,"port",6000);
  assert.equal(st.result.read,200);
  assert.equal(st.result.puzzle,80);
  assert.equal(st.result.g,600);
});
