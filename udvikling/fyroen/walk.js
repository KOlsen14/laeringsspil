(function(root){
"use strict";
const {people}=Island;
const border=[[9,40,52],[17,28,65],[23,24,76],[29,19,73],[38,27,73],[51,15,84],[58,16,82],[70,26,69],[81,33,76],[91,35,65],[94,39,58]];
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
function land(x,y){
  x=clamp(x,9,94);
  const i=border.findIndex((b,j)=>j>0&&x<=b[0]),a=border[i-1],b=border[i];
  const at=k=>a[k]+(b[k]-a[k])*(x-a[0])/(b[0]-a[0]);
  return {x,y:clamp(y,at(1),at(2))};
}
function sprite(person){
  const {coat,hat,skin}=person||{coat:"#ffc332",hat:"#f6a412",skin:"#ffc995"};
  return `<svg class="sprite" viewBox="0 0 42 57" aria-hidden="true">
    <g stroke="#12282a" stroke-width="2.1" stroke-linejoin="round">
      <path class="boot" fill="#28474e" d="M12 43h8v11H9v-4l3-1z"/>
      <path class="boot other" fill="#28474e" d="M23 43h7v6l4 2v3H23z"/>
      <path fill="${hat}" d="M8 27h15v17H6V31z"/>
      <path fill="${coat}" d="M14 26l-6 7-3 9 6 2 3-5-2 8h20l-2-9 3 6 5-3-4-10-6-5z"/>
      <path fill="#fff5ce" d="M13 28l9 8 8-8M22 35v11"/>
      <path fill="#293437" d="M8 22Q4 4 22 5q16 0 14 18l-3 7-20-1z"/>
      <rect x="11" y="12" width="23" height="18" rx="8" fill="${skin}"/>
      <path fill="${coat}" d="M8 16Q8 3 21 3q13 0 14 13z"/>
      <path fill="${hat}" d="M${person?"7 13h29v5H7z":"7 13h28l5 5H3z"}"/>
      <path d="M17 7h6" stroke="#fff4c2"/>
      <path d="M18 21v2m11-2v2m-7 3q2 1 4 0"/>
      <path d="M15 31l-2 10" stroke="${person?"#fbe6cc":"#0b7173"}" stroke-width="3"/>
    </g></svg>`;
}
function cast(s){
  const actors=people.map(n=>{
    const met=n.place?s.clues.includes(n.place):s.mystery;
    return `<button class="actor ${met?'met':''}" data-person="${n.id}" style="left:${n.x}%;top:${n.y}%" aria-label="Tal med ${n.name}"><span>${n.name}</span>${sprite(n)}</button>`;
  }).join("");
  return actors+`<div id="walker" aria-label="Din figur i gul regnjakke"><span>Dig</span>${sprite()}</div><div id="destination" hidden></div>`;
}
function mount(s,save,visit,talk,room){
  const limit=room?.limit||land;
  const board=document.querySelector(room?".floor":".atlas"),hero=board.querySelector("#walker"),target=board.querySelector("#destination");
  const prompt=document.querySelector("#near"),guide=document.querySelector("#guide");
  const ctrl=new AbortController(),on=(el,k,fn)=>el.addEventListener(k,fn,{signal:ctrl.signal});
  const options=room?.objects||[...people,...Voyage.all.filter(p=>Voyage.unlocked(s,p))];
  const keys=new Set(),vectors={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]};
  let aim=null,frame=0,last=0,near=null;
  let scale=board.clientWidth/board.clientHeight;
  const distance=(a,b)=>Math.hypot((a.x-b.x)*scale,a.y-b.y);
  const approach=p=>room?limit(p.x,p.y+9):land(p.x+(p.x>50?-1:1)*9/scale,p.y+2);
  on(window,"resize",()=>{scale=board.clientWidth/board.clientHeight;render();});
  const position=(el,p)=>{el.style.left=p.x+"%";el.style.top=p.y+"%";};
  function render(){
    position(hero,s.player);
    const closest=options.reduce((a,b)=>distance(s.player,a)<distance(s.player,b)?a:b);
    const next=distance(s.player,closest)<(room?16:11)?closest:null;
    if(next===near)return;
    near=next;
    prompt.hidden=!next;guide.hidden=!!next;
    if(next)prompt.textContent=room?"Undersøg "+next.name.toLowerCase()+" · E":(next.job?"Tal med ":"Besøg ")+next.name+" · E";
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;last=0;aim=null;keys.clear();target.hidden=true;
    if(hero.classList.contains("walking"))save();
    hero.classList.remove("walking");
  }
  function interact(p){
    stop();
    if(room)visit(p.i);else if(p.job)talk(p);else visit(p.id);
  }
  function tick(now){
    if(document.querySelector("dialog").open||!board.isConnected)return stop();
    const d=Math.min(0.055,(now-last)/1000)*43;last=now;
    let dx=0,dy=0;
    for(const k of keys){dx+=vectors[k][0];dy+=vectors[k][1];}
    const pos=s.player;
    if(aim){
      dx=(aim.x-pos.x)*scale;dy=aim.y-pos.y;
      if(Math.hypot(dx,dy)<=d+0.12){
        const {x,y,item}=aim;
        s.player={x,y};render();stop();
        if(item)interact(item);
        return;
      }
    }
    const length=Math.hypot(dx,dy);
    if(!length)return stop();
    if(dx)hero.classList.toggle("west",dx<0);
    s.player=limit(pos.x+dx*d/length/scale,pos.y+dy*d/length);
    render();frame=requestAnimationFrame(tick);
  }
  function start(){
    if(frame)return;
    hero.classList.add("walking");hero.classList.remove("spawn");
    last=performance.now()-16;tick(performance.now());
  }
  on(document,"keydown",e=>{
    if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||document.querySelector("dialog").open)return;
    const k=e.key.toLowerCase();
    if(Object.hasOwn(vectors,k)){
      e.preventDefault();aim=null;target.hidden=true;keys.add(k);start();
    }else if(k==="e"&&near&&!e.repeat){e.preventDefault();interact(near);}
    else if(k==="escape")stop();
  });
  on(document,"keyup",e=>keys.delete(e.key.toLowerCase()));
  on(window,"blur",stop);on(window,"pagehide",stop);
  on(prompt,"click",()=>{if(near)interact(near);});
  on(board,"click",e=>{
    const b=e.target.closest("button");
    const item=b&&room?options.find(p=>String(p.i)===b.dataset.prop):b&&options.find(p=>p.id===(b.dataset.person||b.dataset.go));
    if(b&&!item)return;
    // Tastaturaktivering og genveje fører direkte til stedet.
    if(item&&e.detail===0){
      if(room||item.job){s.player=approach(item);render();save();interact(item);}
      return;
    }
    e.stopPropagation();
    const r=board.getBoundingClientRect();
    const goal=item?approach(item):limit(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height);
    aim={...goal,item};keys.clear();target.hidden=false;position(target,aim);
    start();
  });
  s.player=limit(s.player.x,s.player.y);render();if(!room&&s.player.x===50&&s.player.y===71)hero.classList.add("spawn");
  return ()=>{stop();ctrl.abort();};
}
root.Walking={mount,cast,sprite,land};
})(globalThis);
