const test=require("node:test");
const assert=require("node:assert/strict");
const Rooms=require("../rooms");
const V=require("../voyage");
test("Otte rum med én bestemt kommagrænse, en ekstra ledetråd og ét mål",()=>{
  const answers={port:"trække, indtil",glass:"snor, løber",mast:"tilbage, hvis",boat:"lomme, og",light:"sender, skal",lake:"stærkere, når",cave:"ved, at",hide:"kikkerten, indtil"};
  assert.equal(V.all.length,8);
  assert.equal(new Set(Object.values(Rooms.rooms).map(r=>r.scene)).size,8);
  for(const p of V.all){
    const r=Rooms.rooms[p.id];
    assert.equal(r.line.split(",").length,2,p.name);
    assert.equal(r.line.split(" ").slice(r.after,r.after+2).join(" "),answers[p.id]);
    assert.notEqual(r.goal,r.key);
    assert.equal(new Set(r.props).size,3);
    const floor=Rooms.floor(r);
    for(const o of floor.objects){
      assert.deepEqual(floor.limit(o.x,o.y+9),{x:o.x,y:o.y+9});
      assert.ok(floor.limit(o.x,0).y>o.y);
    }
    assert.ok(r.extra);
  }
});
test("Hovedrummenes handlinger svarer til beskederne og tåler afbrydelser",()=>{
  const solutions={port:"Grøn",glass:"Blå",mast:"Midten",boat:"Højre lomme"};
  for(const [id,answer] of Object.entries(solutions)){
    const r=Rooms.rooms[id],m=r.mechanism;
    assert.equal(m.choices[m.answer],answer);
    const s=V.fresh();
    Object.assign(s.areas[id],{repaired:true,seen:[r.key],player:{x:26,y:76}});
    const a=V.restore(s).areas[id];
    assert.equal(a.switchOn,false);
    assert.equal(a.repaired,true);
    assert.deepEqual(a.seen,[r.key]);
    assert.deepEqual(a.player,{x:26,y:76});
  }
});
