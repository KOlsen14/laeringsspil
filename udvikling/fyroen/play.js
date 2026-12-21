(function(){
"use strict";
const {places,finale,notes,lake,people,secrets}=Island, V=Voyage, $=q=>document.querySelector(q);
const pics={
  book:"M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14",
  map:"m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3z M9 3v15M15 6v15",
  rules:"M9 18h6M10 22h4M9 15c0-3-4-3-4-8a7 7 0 0 1 14 0c0 5-4 5-4 8z",
  menu:"M3 6h18M3 12h18M3 18h18",
  ship:"M2 14l10-4 10 4-4 6H6zM5 12V6h14v6M9 6V3h6v3M12 10v7",
  leaf:"M3 21 16 8M6 17C0 5 14 5 21 2c0 11-2 20-15 15Z",
  radio:"M9 21l3-12 3 12M6 3Q0 9 6 15M18 3q6 6 0 12M9 6q-3 3 0 6M15 6q3 3 0 6",
  anchor:"M12 8v13M3 13q0 7 9 8 9-1 9-8M1 15l2-3 3 2M18 14l3-2 2 3M7 10h10M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
  light:"M7 22l2-12h6l2 12M7 10h10M8 4h8v6H8zM7 4l5-3 5 3M1 5l4 1M23 5l-4 1M1 10l4-2M23 10l-4-2M9 15h6",
  check:"M4 13l5 5L20 6", back:"M20 12H4m7-7-7 7 7 7", arrow:"M4 12h16m-7-7 7 7-7 7",
  pen:"M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4",
  eye:"M1 12q11-16 22 0-11 16-22 0 M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0"
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+pics[k]+'"/></svg>';
const esc=t=>String(t).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const btn=(to,title,cl="")=>`<button class="${cl}" data-go="${to}">${title}</button>`;
const action=(id,title,cl="primary")=>`<button class="${cl}" data-act="${id}">${title}</button>`;
const choices=(list,key,sel)=>`<div class="choices">${list.map((t,i)=>action(key+i,esc(t),sel===i?"picked":"")).join("")}</div>`;
const key="tekstvaerkstedet:fyroen-v2", main=$("#game"), modal=$("dialog");
let leaveMap,lockEntry="",explore=true,examined=null;
const roomDone=p=>p===finale?s.sent:V.done(s,p);
function showRoom(p){
  const f=s.areas[p.id],r=Rooms.rooms[p.id],done=roomDone(p);
  main.innerHTML=Rooms.view(p,f,done);
  const inspect=(i,wrong)=>{
    examined=i;
    if(i!=null&&!f.seen.includes(i)){f.seen.push(i);save();}
    Rooms.inspect(p,f,done,i,wrong);refreshHands(p);
    if(p===finale&&s.calling){
      const chart=3-r.key-r.goal;
      if(i===chart){
        $("#inspect .inventory").insertAdjacentHTML("beforebegin",action("rejoin","Tilbage til Maja "+icon("radio")));
      }else if(i==null||i===r.goal){
        $("#inspect p").textContent=knowsReef()?"Maja venter på dit svar. Gå tilbage til senderen.":"Maja ser et hvidt blink. Find søkortet i fyrkammeret, og se efter et kryds.";
        const use=$("#inspect [data-enter]");
        if(use)use.textContent="Tilbage til kaldet";
      }
    }
  };
  inspect(examined);
  leaveMap=Walking.mount(f,save,i=>{
    inspect(i);
    if(innerWidth<760&&$("#inspect").getBoundingClientRect().top>innerHeight-120)
      $("#inspect").scrollIntoView({block:"start"});
  },null,Rooms.floor(r,f));
}
function visitItem(){
  const p=here(),f=s.areas[p.id],r=Rooms.rooms[p.id];
  if(!explore||!f.switchOn||(examined!==r.goal&&!f.found&&!roomDone(p)))return;
  f.found=true;explore=false;save();draw();main.focus();window.scrollTo(0,0);
}
function putComma(i){
  const p=here(),r=Rooms.rooms[p.id],f=s.areas[p.id];
  if(!explore||examined!==r.key||f.switchOn||f.repaired)return;
  if(i!==r.after){
    mistake(0);Rooms.inspect(p,f,roomDone(p),examined,i,!!f.helped);f.helped=true;refreshHands(p);
    $('#inspect [data-comma="'+i+'"]').focus({preventScroll:true});return;
  }
  f.repaired=true;
  if(r.mechanism){
    save();Rooms.inspect(p,f,roomDone(p),examined);refreshHands(p);$("#inspect [data-handle]").focus({preventScroll:true});return;
  }
  activateRoom(f);
}
function activateRoom(f){
  f.switchOn=true;save();draw();
  main.focus({preventScroll:true});
  if(innerWidth<760) $(".floor").scrollIntoView({block:"start"});
}
let s=V.fresh(), view="kort", tool=".", history=[], speak="", detail=false, storage=true;
function warn(){storage=false;$("#status").textContent="Kun gemt i denne fane";}
const C=Crew,activeKey="fyroen:v3:active",legacySlot=C.slot({mode:"solo"}),bar=$("#playbar");
const memory=new Map();
let slot="",activeId=null,run,paused=false;
function readRaw(k){
  if(memory.has(k))return memory.get(k);
  try{return localStorage.getItem(k);}catch{warn();return null;}
}
function readSlot(k){
  const raw=readRaw(k)??(k===legacySlot?readRaw(key):null);
  if(!raw)return null;
  try{const parsed=JSON.parse(raw);return parsed?.areas?parsed:null;}catch{return null;}
}
function storeRaw(k,v){
  memory.set(k,v);
  if(storage)try{localStorage.setItem(k,v);}catch{warn();}
}
function save(){
  if(!slot||!run)return;
  // Gem også den aktive tid i kladden. Den løbende starttid bor kun i denne fane.
  if(activeId) {
    const st=run.stages[activeId],now=Date.now();
    st.elapsed=C.elapsed(st,now);st.since=now;
  }
  storeRaw(slot,JSON.stringify({...s,run}));
  if(storage)$("#status").textContent="Gemt på denne enhed";
}
function stopTime(){
  if(activeId&&run)C.pause(run.stages[activeId],Date.now());
  activeId=null;
}
function choose(config){
  slot=C.slot(config);
  const old=readSlot(slot);
  s=V.restore(old);
  run=old?C.restore(old.run,s):C.fresh(config);
  run.config=C.settings(config);
  storeRaw(activeKey,slot);save();go("kort");
}
function lobby(){
  stopTime();save();
  if(modal.open)modal.close();
  leaveMap?.();leaveMap=null;
  view="start";bar.hidden=true;bar.innerHTML="";
  document.body.classList.add("starting");
  storeRaw(activeKey,"");
  Lobby.setup(main,run?.config,readSlot,choose);
  window.scrollTo(0,0);
}
function tickClock(){
  const target=$("#remain"),st=run?.stages[activeId];
  if(!target||!st||!st.limit)return;
  const left=C.remaining(st,Date.now()),msg=left?C.format(left):"0:00 · Fortsæt uden bonus";
  if(target.textContent!==msg)target.textContent=msg;
  target.parentElement.classList.toggle("low",left<60000);
}
function showBar(p,editing=false){
  bar.hidden=false;
  bar.innerHTML=Lobby.head(run,p,editing);
  tickClock();
}
function updateStage(p){
  const st=p&&run.stages[p.id];
  const playing=p&&!(p===finale&&(V.count(s)<4||(!explore&&logCount()<3)));
  if(activeId&&(!playing||activeId!==p.id))stopTime();
  if(p&&st&&!st.result&&C.isDone(s,p)){
    C.finish(run,p.id,Date.now());activeId=null;save();
  }else if(playing&&!st?.result&&!document.hidden){
    const was=activeId;
    activeId=p.id;
    C.start(run,p.id,Date.now());
    if(was!==activeId)save();
  }
  showBar(p,!!(p&&!explore&&!run.stages[p.id]?.result)||view.startsWith("note"));
}
function refreshHands(p){
  if(!run.config.pair)return;
  const editing=!!$("#inspect [data-comma]");
  showBar(p,editing);
  const [op,code]=C.roles(run);
  const stage=run.stages[p.id];
  if(!stage||stage.result)return;
  const who=$("#inspect .cap");
  if(who)who.textContent=(editing?code:op)+" · "+who.textContent;
  const cue=document.createElement("details");
  cue.className="duo-cue";
  const moving=!!$("#inspect [data-handle]");
  if(editing)$("#inspect .instruction").textContent=code+", læs beskeden højt for "+op+". Tryk på ordet lige før det manglende komma.";
  if(moving)$("#inspect .controls-row").insertAdjacentHTML("beforebegin",`<small class="pass">${code}, giv musen til ${op}. Forklar, hvad beskeden betyder.</small>`);
  cue.innerHTML=`<summary>${editing?"Makkerspor":"Sådan hjælper I hinanden"}</summary><p>${editing?Lobby.clues[p.id]:"Gå på jagt i rummet. Beskriv fundet for "+code+". Giv musen videre, når I skal rette en tekst."}</p>`;
  $("#inspect .inventory")?.before(cue);
}
function mistake(k){C.miss(run,view,k);save();}
function pausePage(){
  if(view==="start")return;
  stopTime();paused=true;save();
}
function resumePage(){
  if(view!=="start"&&paused){paused=false;updateStage(here());}
}
window.addEventListener("pagehide",pausePage);
window.addEventListener("pageshow",resumePage);
document.addEventListener("visibilitychange",()=>document.hidden?pausePage():resumePage());
setInterval(tickClock,250);
const here=()=>V.all.find(p=>p.id===view);
const report=t=>{$("#feedback").textContent=t;};
const fb=()=>'<div id="feedback" role="status" aria-live="polite">'+esc(speak)+'</div>';
const back=()=>btn("kort",icon("back")+" Økort","back");
const logCount=()=>s.logs.filter(l=>l.saved).length;
function go(to){
  document.body.classList.remove("starting");
  if(activeId&&to!==view){stopTime();save();}
  const from=view;examined=null;explore=!(to==="light"&&from.startsWith("note")&&s.areas.light.found);
  const destination=V.all.find(p=>p.id===to);
  if(destination){
    if(!V.unlocked(s,destination))return;
    s.player=Walking.land(destination.x+(destination.x>50?-6:6),destination.y+(destination.y>60?-7:8));
    save();
  }
  if(modal.open)modal.close();view=to;lockEntry="";tool=".";history=[];detail=false;draw();main.focus({preventScroll:true});window.scrollTo(0,0);}
function draw(msg=""){
  leaveMap?.();leaveMap=null;
  speak=msg;
  const p=here();
  updateStage(p);
  $("#home").classList.toggle("active",view==="kort");
  $("#book").classList.toggle("active",view==="bog"||view.startsWith("note"));
  if(p&&explore&&(!p.secret||s.areas[p.id].unsealed)&&(p!==finale||V.count(s)===4)){
    showRoom(p);return;
  }
  main.innerHTML=view==="kort"?map():view==="bog"?book():p?locationView(p):note(Number(view.slice(4)));
  if(view==="kort")leaveMap=Walking.mount(s,save,go,talk);
}
function clues(){
  return places.map(p=>{
    const f=s.areas[p.id], ok=V.done(s,p);
    return btn(p.id,icon(ok?"check":p.icon)+`<span>${p.find}<small>${p.name}</small></span><b>${ok?p.answer+(p.id==="mast"?".00":""):f.found?"Fortsæt":"···"}</b>`,ok?"row found":"row");
  }).join("");
}
const routes={
  port:"Vagten klippede en kode i den sidste billet. Led efter et rum med udsigt til færgen.",
  glass:"Gartneren kender antennens retning. Han arbejder et sted, hvor det drypper på glas.",
  boat:"Vagten gemte bådens navn mellem årer og redningsveste. Hvad mon den første linje gemmer?",
  mast:"Nogen har optaget det sidste kald. Følg det røde lys for enden af den høje antenne."
};
function nextTrail(){
  const last=places.find(p=>p.id===s.lastFind);
  const target=places.find(p=>p.id===last?.next&&!V.done(s,p))||places.find(p=>!V.done(s,p));
  return target?routes[target.id]:"Senderen i fyret mangler kun dig. Saml sporene i ét kald.";
}
function distress(){
  const n=V.count(s);
  if(s.sent)return "Maja er i sikkerhed. Du kan genlæse beskeden i fyret.";
  if(s.calling)return "Maja styrer mod et hvidt blink. Gå tilbage til fyret, og svar båden.";
  if(n===4)return logCount()===3?nextTrail():"Du har alle fire spor. Gør dine noter til Liv færdige, før I kalder båden op.";
  if(!n)return "»Fyrøen … kan I høre os? Vi ser kun ét lys …« En båd er faret vild. Find de fire spor. Begynd ved færgen, eller tal med øboerne.";
  return nextTrail();
}
function map(){
  const n=V.count(s), open=n===4,idx=nextNote();
  const message=distress();
  return `<div class="intro"><div><div class="cap">Fyrøen &nbsp; / &nbsp; Kapitel 01</div><h1>Signalet fra Fyrøen</h1></div>
  <div class="counter">${[1,2,3,4].map(i=>'<i class="'+(n>=i?'lit':'')+'"></i>').join("")} ${n} af 4 spor</div></div>
  <div class="world"><section class="atlas ${s.sent?"rescued":""}" aria-label="Kort over Fyrøen">
    <img src="fyroen.png" alt="Fyrøen set fra luften med stier mellem skoven, havnen og fyret">
    <div class="beam"></div>
    ${Walking.cast(s)}
    ${V.all.filter(p=>V.unlocked(s,p)).map(p=>{
      const light=p===finale, ok=light?s.sent:V.done(s,p);
      return `<button class="pin ${p.secret?"hidden-site":""} ${light?"tower":""} ${ok?"won":""} ${light&&!open?"locked":""}" style="--x:${p.x}%;left:var(--x);top:${p.y}%" data-go="${p.id}" aria-label="${p.name}, ${ok?"løst":light&&!open?"låst":"undersøg"}"><span>${icon(ok?"check":light&&open?"light":p.icon)}${p.name}</span></button>`;
    }).join("")}
    <div class="north" aria-hidden="true">N<span>✧</span></div>
    <div class="mapline"><span id="guide">${icon("map")} Tryk på øen for at gå · Tryk på en person for at tale</span><button hidden id="near" class="primary"></button></div>
  </section>
  <aside><div class="cap">${icon("radio")} Nødkald</div><h2>${s.sent?"Båden er hjemme":s.calling?"Maja svarer":open?logCount()<3?"Vagtskifte":"Tænd senderen":n?"Et nyt spor":"Find båden"}</h2><p>${message}</p>
  <div class="list">${clues()}</div>
  ${idx>=0?noteRequest(idx,true):open?btn("light",s.sent?"Tilbage til fyret":"Gå til fyret "+icon("arrow"),"primary wide"):btn("bog",icon("book")+" Åbn notesbogen "+icon("arrow"),"wide")}
  ${idx<0&&logCount()<3?'<small class="note-tip">Liv skal bruge 3 noter før kaldet. '+(n?"Gemt · "+logCount()+" af 3":"Den første åbner ved dit første spor.")+'</small>':""}</aside></div>
  <div class="field-guide"><span><strong>Du er i gult.</strong> Gå med piletaster eller WASD. Brug E tæt på en person eller et sted.</span>${btn("bog",icon("book")+" De to lys · "+(s.mystery?"Løst":secrets.filter(p=>V.evidence(s,p)).length+" af 2 fund"))}</div>`;
}
function lockView(p){
  const code=p.id==="cave";
  return `<section class="station"><div class="scene" style="--crop:${p.crop}">${explore?back():action("room","← Tilbage til rummet","back")}<h1>${p.name}</h1></div>
    <div class="paper"><div class="cap">${icon("lock")} De to lys</div>
    <h2>${code?"En lås i klippevæggen":"Et ur i trælemmen"}</h2>
    <p>${code?"Ida har ridset tre felter i klippen. Indtast kanalnummeret fra billetten.":"Noa har markeret en urskive på lemmen. Stil uret til bådens næste sendetid."}</p>
    ${code?'<div class="pad">'+Array.from("1234567890",n=>action("lock"+n,n,"")).join("")+'</div>':'<div class="clock">'+action("lockdown","− 1 time","")+'<strong>'+(lockEntry||"20")+'.00</strong>'+action("lockup","+ 1 time","")+'</div>'}
    <div class="actions">${code?'<output>'+lockEntry.padEnd(3,"_")+'</output>'+action("lockerase","Slet sidste",""):""}${action("lockopen","Åbn låsen")}${btn("bog","Se mine spor")}</div>${fb()}</div></section>`;
}
function locationView(p){
  const f=s.areas[p.id], isF=p===finale;
  if(p.secret&&!f.unsealed)return lockView(p);

  if(p===lake)f.found=true;
  let body;
  if(isF && V.count(s)<4) body=`<h2>Senderen er låst</h2><p>En seddel hænger på døren. »Find kanal, retning, sendetid og bådens navn. Du bestemmer selv rækkefølgen.«</p>${clues()}`;
  else if(isF && s.sent) body=end();
  else if(isF && s.calling) body=mayday();
  else if(isF && logCount()<3) body=`<div class="cap">Vagtskifte · ${logCount()} af 3 noter</div><h2>Liv tager over i fyret</h2><p>»Mens du gør radioen klar, læser jeg dine noter. Så kan jeg følge med, hvis signalet svigter igen.«</p>${noteRequest(nextNote())}`;
  else if(isF && !s.tuned) body=panel();
  else if(p.secret&&V.done(s,p)) body=`<div class="cap">De to lys · Hemmeligt fund</div><h2>${p.item}</h2><blockquote>${esc(V.join(f.a))}</blockquote><p>${p.reveal}</p><p class="lesson">${secrets.every(q=>V.evidence(s,q))?s.mystery?"Mysteriet er løst.":"Begge fund er klar. Tal med Liv på stien vest for fyret.":route(secrets.find(q=>q!==p))}</p>${btn("kort","Tilbage til øen","primary")}`;
  else if(p===lake && V.done(s,p)) body=`<div class="cap">Flaskepost · Ekstra spor</div><h2>Et farligt lys</h2><blockquote>${esc(V.join(f.a))}</blockquote><p>${lake.reveal}</p>${btn("kort","Tilbage til kortet","primary")}`;
  else if(!isF && V.done(s,p)) body=reward(p);
  else if(!isF && f.opened && !f.decoded) body=puzzle(p);
  else if(isF && f.opened) body=finish();
  else body=editor(p);
  const r=Rooms.rooms[p.id];
  const heading=explore?back():action("room","← Tilbage til rummet","back");
  const award=!explore&&run.stages[p.id]?.result?Lobby.award(run,p.id):"";
  return `<div class="station"><div class="scene document-scene"><div class="doc-art room-art ${r.scene>=4?"other-room":""}" style="--rx:${r.scene%2?100:0}%;--ry:${r.scene%4>=2?100:0}%"></div>${heading}<h1>${r.title}</h1></div><section class="paper">${award}${body}</section></div>`;
}
function editor(p){
  const f=s.areas[p.id];
  const tools=[[".","Punktum"],[",","Komma"],["?","Spørgsmålstegn"],["Aa","Stort eller lille begyndelsesbogstav"],["¶","Nyt afsnit"],["∅","Fjern tegn"]];
  return `<div class="cap">${p.kind} · Startkomma</div><h2>${f.decoded?"Ret de sidste tegn":p===finale?"Gør beskeden klar til Maja":p.item}</h2>
  ${run.config.pair?`<p class="pass">${C.roles(run)[0]} læser højt. ${C.roles(run)[1]} retter og forklarer tegnene.</p>`:""}
  <p>${p.assignment}</p><div class="tools" aria-label="Tegnmenu">${tools.map(([symbol,name])=>`<button title="${name}" aria-label="${name}" aria-pressed="${tool===symbol}" data-tool="${symbol}">${symbol}</button>`).join("")}${action("undo","↶ Fortryd","undo")}</div>
  <small id="tip">${tip()}</small>
  <div class="text" aria-label="Rediger teksten">${words(f.a)}</div>
  <div class="actions">${action("check",p===finale?"Tjek beskeden":f.decoded?"Gem sporet":"Tjek teksten")} ${action("help",icon("rules")+" Hint","")} ${action("clear","Forfra","bare")}</div>${fb()}
  <details><summary>Sådan retter du</summary>Vælg først et værktøj. Tryk derefter på et ord. Vælg samme tegn igen for at fjerne det. Du kan også bruge piletasterne mellem ordene og skrive punktum, komma, spørgsmålstegn, A eller Enter for afsnit. Brug Delete til at fjerne et tegn.</details>`;
}
function tip(){return {"Aa":"Tryk på et ord for at skifte mellem stort og lille begyndelsesbogstav.","¶":"Tryk på det sidste ord i afsnittet for at tilføje eller fjerne et afsnitsskift.","∅":"Tryk på et ord for at fjerne tegnet efter det."}[tool]||"Vælg værktøj, og tryk på et ord. Nu sætter du "+({".":"punktum",",":"komma","?":"spørgsmålstegn"})[tool]+" efter ordet.";}
function logStarts(){
  return V.tokens(here().text).map((t,j,a)=>!j||a[j-1].mark==="."?j:-1).filter(j=>j>=0);
}
function words(a,read=false){
  const found=read?logStarts().slice(0,s.areas.boat.entry.length):[];
  return a.map((t,i)=>`<button data-${read?"letter":"word"}="${i}" ${!read&&i?'tabindex="-1"':""}>${found.includes(i)?"<mark>"+esc(t.word[0])+"</mark>"+esc(t.word.slice(1)):esc(t.word)}<b>${t.mark}</b></button>${t.br?'<div class="break"></div>':" "}`).join("");
}
function edit(i,m){
  const p=here(),f=s.areas[p.id], t=f.a[i];
  if(m==="¶" && i===f.a.length-1) return report("Et afsnitsskift skal stå mellem to dele af teksten.");
  if(m==="Aa" && !/^\p{L}/u.test(t.word)) return report("Vælg et ord med bogstaver.");
  history.push(structuredClone(f.a));
  if(history.length>80)history.shift();
  if(m==="Aa") t.word=(t.word[0]===t.word[0].toLowerCase()?t.word[0].toUpperCase():t.word[0].toLowerCase())+t.word.slice(1);
  else if(m==="¶") t.br=!t.br;
  else t.mark=t.mark===m||m==="∅"?"":m;
  refresh(i);
}
function refresh(i){
  save(); detail=false; report(""); $(".text").innerHTML=words(s.areas[view].a);
  focusWord(i);
}
function focusWord(i){
  const el=$('[data-word="'+i+'"]');
  if(el){$('[data-word][tabindex="0"],[data-word]:not([tabindex])')?.setAttribute("tabindex","-1");el.tabIndex=0;el.focus({preventScroll:true});}
}
function checkText(p,f){
  const v=V.check(p,f.a);
  f.tries++;
  if(v.solved){
    f.opened=true;f.pending=false;
    if(f.decoded&&places.includes(p))s.lastFind=p.id;
    save(); draw(v.yellow?"Godkendt med komma mellem tæt forbundne helsætninger. Et punktum kunne også give en tydelig pause.":p.rule);
    main.focus();return;
  }
  mistake(0);
  if(p!==finale&&!f.decoded&&v.score>=.5){
    $("#feedback").textContent="Du kan prøve gåden nu og rette de sidste tegn bagefter. "+V.hint(p,f.a,f.tries>=3);
    $("#feedback").insertAdjacentHTML("beforeend",action("early","Prøv gåden nu",""));
    return;
  }
  report(V.hint(p,f.a,f.tries>=3));
}
function puzzle(p){
  const f=s.areas[p.id],v=V.check(p,f.a);
  let control="";
  if(p===lake||p.secret)control=choices(p.options,"lake",f.entry===""?null:Number(f.entry));
  if(p.format==="letters") control='<div class="text">'+words(f.a,true)+'</div>';
  if(p.format==="pad") control='<div class="pad">'+Array.from("1234567890",n=>action("key"+n,n,"")).join("")+'</div>';
  if(p.format==="clock") control='<div class="clock">'+action("minus","− 1 time","")+'<strong>'+(f.entry||"20")+'.00</strong>'+action("plus","+ 1 time","")+'</div>';
  if(p.format==="compass") control='<div class="compass">'+["nord","vest","øst","syd"].map(t=>action("dir"+t,t,f.entry===t?"picked":"")).join("")+'</div>';
  return `<div class="cap">${p.kind}</div><h2>${p.item}</h2>
  ${p.format!=="letters"?'<blockquote>'+esc(V.join(f.a))+'</blockquote>':""}
  <p class="lesson ${v.yellow?"yellow":""}">${v.solved?(v.yellow?"Godkendt med komma mellem tæt forbundne helsætninger. Du kan også vælge punktum. ": "")+p.rule:"Der mangler stadig rettelser. Du kan vende tilbage til teksten."}</p>
  <h3>${p.puzzle}</h3>${control}
  ${p.format==="letters"&&f.entry===p.answer?'<p class="lesson">Læs de fremhævede bogstaver i rækkefølge. De fire sætningsstarter gemmer et navn.</p>':""}
  <div class="actions">${["letters","pad"].includes(p.format)?'<output>'+esc(f.entry.padEnd(p.answer.length,"_"))+'</output>'+action("erase","Slet sidste",""):""}
  ${action("decode","Tjek spor")} ${action("riddlehint","Hint","")} ${action("ret","Til teksten","bare")}</div>${fb()}`;
}
function noteRequest(i,compact=false){
  const invitations=[
    "»Jeg skal holde øje med havet. Skriv, hvad du fandt, og hvad du undrer dig over.«",
    "»Vi har flere spor nu. Hvilke to hænger sammen? Skriv din teori, mens du husker detaljerne.«",
    "»Jeg skal afløse dig ved radioen. Skriv, hvad du ved, og hvad besætningen skal gøre.«"
  ];
  const label=["Første fund · 2 sætninger","Din teori · 3–4 sætninger","Rapport · 4–6 sætninger"][i];
  return `<section class="request ${compact?"compact":""}"><div class="cap">${icon("pen")} Til Liv · Note ${i+1} af 3</div>${compact?"":"<p>"+invitations[i]+"</p>"}${btn("note"+i,label+" "+icon("arrow"),"primary wide")}</section>`;
}
function reward(p){
  const f=s.areas[p.id];
  const idx=nextNote(), extra=secrets.find(q=>q.needs===p.id);
  return `<div class="cap">${icon("check")} Spor gemt · ${V.count(s)} af 4</div><h2>${p.find} · ${p.answer}${p.id==="mast"?".00":""}</h2>
    <p>${p.reveal}</p><blockquote>${esc(V.join(f.a))}</blockquote><p class="lesson">${V.check(p,f.a).yellow?"Komma mellem de to tæt forbundne helsætninger er også godkendt. ":""}${p.rule}</p>
    ${extra?'<p class="lesson">De to lys · '+route(extra)+'</p>':""}
    ${idx>=0?noteRequest(idx):""}<p>${nextTrail()}</p>
    <div class="actions">${btn("kort","Tilbage til øen "+icon("map"),idx>=0?"":"primary")}${V.count(s)===4?btn("light","Til fyret"):""}${V.count(s)===2&&!V.done(s,lake)?btn("lake","Nyt spor ved skovsøen"):""}</div>`;
}
function panel(){
  return `<div class="cap">Fyrvagten · Senderen</div><h2>Genskab kaldet</h2>
  <p>På pulten ligger seks brikker fra dine fund. To beskriver, hvad der skete tidligere. Vælg de fire, du skal bruge nu, i sætningens rækkefølge. Tryk på en indsat brik for at fjerne den.</p>
  <div class="slots">${["Kald","på kanal","mod","klokken"].map((t,i)=>{
    const target=["boat","port","glass","mast"][i];return t+" "+action("out"+target,esc(s.panel[target]||"___"),"slot");}).join(" ")}.</div>
  <div class="actions">${V.signals.filter(p=>!Object.values(s.panel).includes(p.answer)).map(p=>action("in"+p.id,p.answer,"tile")).join("")}</div>
  ${action("tune","Tænd senderen")}${fb()}
  <details><summary>Genlæs dine fund</summary>${places.map(p=>`<h3>${p.name}</h3><blockquote>${esc(V.join(s.areas[p.id].a))}</blockquote>`).join("")}</details>`;
}
function finish(){
  const q=finale;
  return `<div class="cap">Klar til at sende</div><h2>Hvorfor skal de vente?</h2>
  <blockquote>${esc(V.join(s.areas.light.a))}</blockquote>${V.done(s,lake)?'<p class="lesson">Flaskeposten · '+lake.reveal+'</p>':""}<p>${q.puzzle}</p>
  ${V.united(s)?'<p class="lesson">'+q.options[q.correct]+' '+q.why[q.reason]+'</p>':choices(q.options,"phrase",s.phrase)+'<h3>Hvorfor virker din sætning?</h3>'+choices(q.why,"reason",s.reason)+action("combine","Tilføj sætningen")}
  ${fb()}${V.united(s)?'<details><summary>Liv har alle tre noter</summary>'+noteRows()+'</details>'+(V.ready(s)?action("send","Send kaldet til Maja","primary wide"):"<p>Gem de tre korte noter, før du sender. Du kan bruge dine tidligere noter som hjælp.</p>"):""}`;
}
function knowsReef(){
  const r=Rooms.rooms.light;
  return s.mystery||V.done(s,lake)||s.areas.light.seen.includes(3-r.goal-r.key);
}
function signalWindow(safe=false){
  return `<div class="night-watch ${safe?"safe":""}" role="img" aria-label="${safe?"Maja venter ved bøjen":"Et hvidt lys blinker ved revet. Maja nærmer sig fra venstre."}">
    <div class="skyline"></div><div class="shore"></div><div class="shine"></div><span class="reef">Revet</span>
    <div class="buoy"><i></i><span>Bøjen</span></div>
    <svg class="cutter" viewBox="0 0 140 74" aria-hidden="true">
      <path d="M7 51h80l47-10-19 24H23z" fill="#b4492a"/><path d="M4 50h84l46-10M21 63h95" stroke="#f6e8c8" stroke-width="4"/>
      <path d="M36 49V26h41l9 23Z" fill="#f3d9a8"/><path d="M30 26h51M56 26V6M47 13h20" stroke="#422b20" stroke-width="4"/>
      <path d="M40 31h12v10H40zm17 0h16l4 10H57z" fill="#ffb434"/><circle cx="56" cy="5" r="4" fill="#fff1a7"/>
    </svg>
    <span class="time">${safe?"22.01 · Kontakt":"22.00 · Kanal 314"}</span>
  </div>`;
}
function mayday(){
  if(!knowsReef()){
    return `<div class="cap">${icon("radio")} Et sidste svar · 22.00</div>
      <h2>»Vi ser et blink. Skal vi sejle ind?«</h2>
      <blockquote>»Det blinker hvidt lige foran os. Er det havnen? Fyrøen, svar!«</blockquote>
      <p>Du mangler at finde ud af, hvad lyset viser. Liv har sat et kryds på søkortet i fyrkammeret.</p>
      ${action("room","Find søkortet i rummet")}`;
  }
  const place=s.negation;
  const slot=i=>`<button data-act="neg${i}" class="negative ${place===i?"picked":""}" aria-pressed="${place===i}" aria-label="Sæt ikke efter ${i===0?"Sejl":"Vent"}">${place===i?"ikke":"…"}</button>`;
  return `<div class="cap">${icon("radio")} Et sidste svar</div>
    <h2>»Vi ser et blink. Skal vi sejle ind?«</h2>${signalWindow()}
    <p>${s.mystery?"Liv peger på sit røde mærke. »Havnen lyser rødt. De følger det hvide blink på revet!«":V.done(s,lake)?"Du husker flaskeposten. I tågen ligner lampen på revet et havnelys.":"Det hvide blink er lige ved krydset på søkortet. Maja har kurs mod revet."}</p>
    <p>Støjen slugte ordet <strong>ikke</strong>. Sæt det ind ét sted i dit svar, så Maja bliver ved bøjen.</p>
    <div class="last-call">Sejl ${slot(0)} mod blinket. Vent ${slot(1)} ved bøjen.</div>
    ${place!=null?'<p class="lesson">Du vil sende »'+(place===0?"Sejl ikke mod blinket. Vent ved bøjen.":"Sejl mod blinket. Vent ikke ved bøjen.")+'«</p>':""}
    ${action("reply","Svar Maja "+icon("radio"))}${fb()}`;
}
function end(){
  return `<div class="cap">${icon("radio")} Svar fra Maja · 22.01</div><h2>Tre blink i tågen</h2>${signalWindow(true)}
  <blockquote>»Fyrøen, vi hører jer! Vi er ved bøjen. ${V.done(s,lake)?"Vi troede, at lyset på revet var havnen.":"Vi kunne ikke se revet i tågen."} ${s.negation===0?"Vi hørte ordet ‘ikke’ i tide. Tak!":"Godt, I fik os til at vente."}«</blockquote>
  <p>Da tågen letter, glider Maja ind ved siden af færgen. Ved roret står nattevagten. Det var ham, der gemte bådens navn i logbogen.</p>
  ${s.mystery?"<p class='lesson'>På søkortet ser du Livs røde mærke. Sømanden genkender sin stemme på båndet. »Det hvide blink var revet. Næste gang holder jeg øje med det faste røde lys.«</p>":""}
  <details><summary>Næste vagt har fået din rapport</summary><p class="keep">${esc(s.logs[2].text)}</p></details>
  <details><summary>Læs din udsendelse igen</summary><p class="keep">${esc(V.join(s.areas.light.a))}\n${finale.options[finale.correct]}${s.negation===0?"\nSejl ikke mod blinket. Vent ved bøjen.":""}</p></details>
  <div class="actions">${btn("kort","Se øen","primary")}${btn("bog","Læs dine noter")}</div>`;
}
function nextNote(){return notes.findIndex((n,i)=>n.unlock<=V.count(s)&&!s.logs[i].saved);}
function noteRows(){
  return notes.map((n,i)=>`<button class="row" data-go="note${i}" ${V.count(s)<n.unlock?"disabled":""}>${icon(s.logs[i].saved?"check":V.count(s)<n.unlock?"lock":"pen")}<span>${n.title}<small>${i===0?"2":i===1?"3–4":"4–6"} sætninger</small></span><b>${s.logs[i].saved?"Gemt":V.count(s)<n.unlock?"Kræver "+n.unlock+" spor":"Skriv"}</b></button>`).join("");
}
function book(){
  return `<div class="station paper">${back()}<h1>Notesbog</h1><p>Genbesøg et fund, eller skriv dine egne noter undervejs. Du skal bruge dem til vagtskiftet i fyret.</p>
  <section class="bookgrid"><div><h2>Mine spor</h2>${clues()}${V.count(s)>=2?btn("lake",icon("eye")+" Skovsøen · Ekstra spor","row"):""}</div><div><h2>Din tur</h2>${noteRows()}</div></section>
  ${journal()}
  ${V.count(s)===4?btn("light","Til fyret "+icon("arrow"),"primary"):""}</div>`;
}
function note(i){
  const n=notes[i],l=s.logs[i],locked=s.sent||s.calling;
  return `<div class="station paper">${btn("bog",icon("back")+" Notesbog","back")}<div class="cap">Til Liv · Note ${i+1} af 3</div><h1>${n.title}</h1>
    ${run.config.pair&&!locked?`<p class="pass">${C.roles(run)[0]} foreslår en formulering. ${C.roles(run)[1]} skriver. Læs noten højt sammen.</p>`:""}
    <p>${n.prompt}</p>
    <div class="clue-strip">${places.filter(p=>V.done(s,p)).map(p=>`<span>${p.find} <b>${p.answer}${p.id==="mast"?".00":""}</b></span>`).join("")}</div>
    <details><summary>Se dine spor og tidligere noter</summary>${V.done(s,lake)?"<p>"+lake.reveal+"</p>":""}${places.filter(p=>V.done(s,p)).map(p=>'<p>'+p.find+" · "+p.answer+" — "+p.reveal+'</p>').join("")}${s.logs.slice(0,i).map(a=>a.saved?'<blockquote>'+esc(a.text)+'</blockquote>':"").join("")}</details>
    <textarea id="writing" rows="6" aria-label="Min note" maxlength="1600" ${locked?"readonly":""}>${esc(l.text)}</textarea>
    ${!locked?action("review","Spørg tekstretteren",""):""}${fb()}
    <div id="confirm">${l.reviewed&&!locked?reviewBody(i):""}</div>
    <div class="actions">${btn("kort","Økort")}${V.count(s)===4?btn("light","Til fyret"):""}</div></div>`;
}
function reviewBody(i){return '<p>'+V.analyze(i,s.logs[i].text).questions.map(esc).join(" ")+'</p>'+action("log","Jeg har læst efter · Gem til Liv");}
function perform(k){
  const p=here(),f=s.areas[view],idx=Number(view.slice(4)),l=s.logs[idx];
  const digit=Number(k.at(-1));
  if(k==="reset"){modal.close();stopTime();leaveMap?.();leaveMap=null;run=C.fresh(run.config,run.records);s=V.fresh();save();go("kort");return;}
  if(k==="review"){
    const analysis=V.analyze(idx,l.text);l.reviewed=analysis.passed;
    $("#confirm").innerHTML=analysis.passed?reviewBody(idx):"";
    report(analysis.passed?"":analysis.questions.join(" "));save();return;
  }
  if(k==="log"&&l.reviewed){
    l.saved=true;save();
    if(s.areas.light.found&&V.count(s)===4)go("light");
    else go("kort");
    return;
  }
  if(k.startsWith("lock")&&p.secret){
    if(k==="lockopen"){
      if(lockEntry!==places.find(t=>t.id===p.needs).answer){if(lockEntry)mistake(2);return report("Låsen sidder stadig fast. Se efter i notesbogen.");}
      f.unsealed=true;save();draw();main.focus();return;
    }
    if(k==="lockup"||k==="lockdown")lockEntry=String((Number(lockEntry||20)+(k==="lockup"?1:23))%24).padStart(2,"0");
    else if(k==="lockerase")lockEntry=lockEntry.slice(0,-1);
    else if(lockEntry.length<3)lockEntry+=digit;
    else return report("Slet det sidste ciffer, eller prøv låsen.");
    draw();$('[data-act="'+k+'"]').focus({preventScroll:true});return;
  }
  if(k==="rejoin"&&p===finale&&s.calling&&knowsReef()){
    explore=false;draw();main.focus();window.scrollTo(0,0);return;
  }
  if(k==="room"){explore=true;examined=null;draw();main.focus();window.scrollTo(0,0);return;}
  if(k==="check"){checkText(p,f);save();return;}
  else if(k==="help"){report(V.hint(p,f.a,detail));detail=true;return;}
  else if(k==="clear"){history.push(f.a);f.a=V.raw(p);refresh(0);return;}
  else if(k==="undo"){if(history.length){f.a=history.pop();refresh(0);}else report("Der er ingen nye rettelser at fortryde.");return;}
  else if(k==="early") f.opened=true;
  else if(k==="ret"){f.opened=false;}
  else if(k.startsWith("lake"))f.entry=String(digit);
  else if(k==="erase")f.entry=f.entry.slice(0,-1);
  else if(k.startsWith("key")){if(f.entry.length<3)f.entry+=digit;else return report("Slet det sidste ciffer, eller tjek koden.");}
  else if(k.startsWith("dir"))f.entry=k.slice(3);
  else if(k==="plus"||k==="minus")f.entry=String((Number(f.entry||20)+(k==="plus"?1:23))%24).padStart(2,"0");
  else if(k==="riddlehint")return report(p.hint);
  else if(k==="decode"){
    const correct=f.entry===p.answer;
    if(!correct){if(f.entry!=="")mistake(2);return report(p.hint);}
    f.decoded=true;
    if(places.includes(p)&&V.check(p,f.a).solved)s.lastFind=p.id;
    if(!V.check(p,f.a).solved){f.pending=true;save();draw("Gåden er løst. "+V.hint(p,f.a,false));main.focus();return;}
  }else if(k.startsWith("in")){
    const dest=["boat","port","glass","mast"].find(id=>!s.panel[id]);
    if(!dest)return report("Alle felter er fyldt. Tryk på den brik i sætningen, du vil skifte.");
    s.panel[dest]=V.signals.find(t=>t.id===k.slice(2)).answer;
  }else if(k.startsWith("out"))delete s.panel[k.slice(3)];
  else if(k==="tune"){
    if(!V.dialed(s)){
      if(Object.keys(s.panel).length<4)return report("Udfyld alle fire felter. Begynd med bådens navn.");
      mistake(2);
      if(s.panel.glass==="øst")return report("Øst er den vej, gartneren kiggede. Hvilken vej pegede pilen? Tryk på »øst« for at skifte retning.");
      if(s.panel.mast==="21")return report("Klokken var 21 ved optagelsen. Hvornår lytter de igen? Tryk på »21« for at skifte tidspunkt.");
      return report("Læs sætningen højt. Hvem kalder du på? Hvilket tal er en kanal, og hvilket er et klokkeslæt?");
    }
    s.tuned=true;
  }else if(k.startsWith("phrase"))s.phrase=digit;
  else if(k.startsWith("reason"))s.reason=digit;
  else if(k==="combine"){
    if(!V.matched(s)&&s.phrase!=null&&s.reason!=null)mistake(0);
    if(!V.matched(s))return report("Hvilket bindeord indleder en årsag? Vælg også en forklaring, der passer til.");
    s.confirmed=true;
  }else if(k==="send"&&V.ready(s)){
    s.calling=true;s.negation=null;
  }else if(k.startsWith("neg")&&s.calling&&p===finale){
    s.negation=digit;
  }else if(k==="reply"&&p===finale&&s.calling&&knowsReef()&&V.ready(s)){
    if(s.negation==null)return report("Vælg først, hvor ordet »ikke« skal stå.");
    if(s.negation!==0)mistake(1);
    if(s.negation!==0)return report("Læs det højt. Nu beder du Maja sejle mod blinket. Hvilken handling skal »ikke« stoppe?");
    s.sent=true;s.calling=false;
  }
  save();draw();
  const again=$('[data-act="'+k+'"]');
  if(again)again.focus({preventScroll:true});else main.focus();
  if(k==="send"||k==="reply")window.scrollTo(0,0);
}
function route(p){
  const person=people.find(n=>n.place===p.id),place=places.find(t=>t.id===p.needs);
  if(!s.clues.includes(p.id))return "Tal med "+person.name+" på "+(p.id==="cave"?"veststien":"øststien")+".";
  if(!V.unlocked(s,p))return person.clue+" Find sporet ved "+place.name+".";
  return V.evidence(s,p)?p.reveal:s.areas[p.id].unsealed?p.name+" er åbnet.":p.name+" er nu på kortet. "+person.clue;
}
function journal(){
  return `<h2>De to lys · Ekstra mysterium</h2>${secrets.map(p=>'<p>'+route(p)+'</p>'+(V.unlocked(s,p)?btn(p.id,"Besøg "+p.name):"")).join("")}
  <p>${s.mystery?"Liv har sat et rødt mærke ved havnen på søkortet.":"Tal med Liv på stien ved fyret, når du har begge fund."}</p>`;
}
function talk(n,part="start",answer){
  const p=secrets.find(q=>q.id===n.place);
  const known=p&&s.clues.includes(p.id);
  const both=secrets.every(q=>V.evidence(s,q));
  const reply=(a,label,cls="")=>`<button class="${cls}" data-talk="${n.id}" data-reply="${a}">${label}</button>`;
  let body="";
  if(part==="task"&&p&&!known){
    const words=n.line.split(" ");
    if(answer===n.after){
      s.clues.push(p.id);save();draw();
      words[n.after]+=",";
      body=`<blockquote>${words.join(" ")}</blockquote><p>${n.why}</p><p class="lesson">${route(p)}</p>`+
        (V.unlocked(s,p)?btn(p.id,"Gå ind i "+p.name,"primary"):btn(p.needs,"Undersøg "+places.find(t=>t.id===p.needs).name,"primary"));
    }else{
      body=`<p>Tryk på det ord, der skal stå komma efter.</p><div class="speech">${words.map((w,i)=>reply("word"+i,w+(answer===i?",":""),answer===i?"picked":"")).join(" ")}</div>
        <p role="status">${answer===undefined?"Vi bruger startkomma.":answer===n.after+1?"Du har fundet ledsætningens første ord. Kommaet skal stå før det. Tryk på ordet foran.":n.hint}</p>`;
    }
  }else if(!p&&both&&part==="listen"){
    if(answer===1){
      s.mystery=true;save();draw();
      body=`<p>»Præcis! Sømanden var på vej mod revet. Nu markerer jeg havnen med rødt på søkortet.«</p><p class="lesson">Mysteriet om de to lys er løst. Dit fund kan nu ses i fyret.</p>`;
    }else{
      body=`<blockquote>»Jeg ser et hvidt blink. Vi styrer direkte mod havnen.«</blockquote><p>${answer===undefined?"Hvad har sømanden overset?":"Sammenlign farven på glasset med det lys, der blinker."}</p><div class="choices">${reply("pick0","Han sejler efter det røde lys.")}${reply("pick1","Han forveksler revets blink med havnens lys.")}${reply("pick2","Han har passeret begge lys.")}</div>
        <details><summary>Se dine fund</summary>${secrets.map(q=>"<p>"+q.reveal+"</p>").join("")}</details>`;
    }
  }else{
    const story=part==="story"?n.story:known?route(p):!p&&s.mystery?"Tak for hjælpen. Det røde mærke på kortet viser nu, hvor havnen ligger.":n.intro;
    body=`<blockquote>${story}</blockquote><div class="choices">`;
    if(part!=="story"&&(p||!s.mystery))body+=reply("story",n.ask);
    if(p) body+=known?btn(V.unlocked(s,p)?p.id:p.needs,V.unlocked(s,p)?"Vis mig "+p.name:"Jeg vil finde sporet"):reply("task","Lad mig sætte kommaet.","primary");
    else if(both&&!s.mystery)body+=reply("listen","Jeg har begge fund. Lad os lytte.","primary");
    else if(!s.mystery)body+=`<p>Fund til Liv · ${secrets.filter(q=>V.evidence(s,q)).length} af 2</p>`;
    body+="</div>";
  }
  const title=`<span class="portrait">${Walking.sprite(n)}${n.name} · ${n.job}</span>`;
  dialog(title,body+reply("bye","Tilbage til øen","bare"));
  $("#modal button")?.focus({preventScroll:true});modal.scrollTop=0;
}
function dialog(title,html){
  $("#modal").innerHTML='<h2 id="modal-title">'+title+'</h2>'+html;if(!modal.open)modal.showModal();
}
$("#logo").innerHTML=icon("light");
for(const [id,pic] of [["home","map"],["book","book"],["rules","rules"],["menu","menu"]])$("#"+id).insertAdjacentHTML("afterbegin",icon(pic));
$("#rules").onclick=()=>dialog("Regelblik",`<p><b>Startkomma</b> · I spillet bruger vi startkomma. Se efter, hvor ledsætningen begynder.</p><blockquote>Jeg tror, at vi er på rette spor.</blockquote>
<p><b>Slutkomma</b> · Slutter en indledende ledsætning, skal der et komma efter den.</p><blockquote>Når tågen letter, kan vi se havnen.</blockquote>
<p><b>Helsætninger</b> · Har begge dele eget grundled og udsagnsled, så se efter kommaet.</p><blockquote>Båden vipper, og træet knager.</blockquote>
<p><b>Stort bogstav</b> · Brug det ved sætningsstart, i navne og i stedordet »I«. Brug ¶ til at vise et skift i tekstens fokus.</p>`);
$("#menu").onclick=()=>dialog("Om spillet",`<button data-crew="start">Skift spilform eller kaldenavn</button><button data-crew="records">Point og rekorder</button><p>Den gule figur er dig. Brug piletasterne eller WASD, og tryk på E ved en person eller et sted. Du kan også trykke direkte på kortet. I rummene kan du vælge tingene og rette en besked for at åbne det næste spor. Tal med Ida og Noa for at opdage to hemmelige steder.</p><p>Følg de fire spor i valgfri rækkefølge. Du kan gå tilbage til kortet midt i en opgave. Skriv dine noter, efterhånden som de åbner.</p><p>Noter gemmes i denne browser. Undlad private oplysninger på en delt computer.</p><a href="klassisk.html">Åbn den første beta</a><hr>${action("ask","Start forfra","")}`);
document.addEventListener("click",e=>{
  const b=e.target.closest("button, [data-go]");if(!b)return;
  if(b.matches("a[data-go]"))e.preventDefault();
  const d=b.dataset;
  if(view==="start")return;
  if(d.crew==="start")return lobby();
  if(d.crew==="records")return dialog(run.config.pair?"Jeres rekorder":"Mine rekorder",Lobby.records(run));
  if(d.crew==="roles")return dialog("Sådan spiller I sammen",Lobby.roleCard(run,here()));
  if(d.crew==="again")d.act="ask";
  if(d.approach!==undefined){
    const target=$('[data-prop="'+d.approach+'"]');
    target.dispatchEvent(new MouseEvent("click",{bubbles:true,detail:1}));return;
  }
  if(d.handle!==undefined){
    const f=s.areas[view],r=Rooms.rooms[view];
    if(!explore||!f.repaired||examined!==r.key||!r.mechanism)return;
    if(Number(d.handle)!==r.mechanism.answer){mistake(1);b.classList.add("tried");$("#response").textContent=r.mechanism.hint;return;}
    activateRoom(f);return;
  }
  if(d.comma!==undefined)return putComma(Number(d.comma));
  if(d.enter!==undefined)return visitItem();
  if(d.talk){
    if(d.reply==="bye")return modal.close();
    const n=people.find(q=>q.id===d.talk);
    if(d.reply.startsWith("word"))return talk(n,"task",Number(d.reply.slice(4)));
    if(d.reply.startsWith("pick"))return talk(n,"listen",Number(d.reply.slice(4)));
    return talk(n,d.reply);
  }
  if(d.go)return go(d.go);
  if(d.act==="ask"){
    $("#modal").innerHTML='<h2 id="modal-title">Slet dit forløb på øen?</h2><p>Det sletter spor og noter for de valgte kaldenavne i denne spilform. Rekorderne bevares.</p>'+action("reset","Nyt forsøg")+action("cancel","Behold","");return;
  }
  if(d.act==="cancel")return modal.close();
  if(d.act)return perform(d.act);
  if(d.tool){tool=d.tool;document.querySelectorAll("[data-tool]").forEach(t=>t.setAttribute("aria-pressed",t===b));$("#tip").textContent=tip();return;}
  if(d.word!==undefined)return edit(Number(d.word),tool);
  if(d.letter!==undefined){
    const f=s.areas.boat, i=Number(d.letter), starts=logStarts();
    if(f.entry.length>=4)return report("Tjek navnet, eller slet et bogstav.");
    if(i!==starts[f.entry.length])return report("Find det første ord i den næste sætning. Gå tilbage til teksten, hvis du mangler punktummer.");
    if(f.a[i].word[0]!==f.a[i].word[0].toUpperCase()&&i>0&&f.a[i-1].mark!==".")return report("Bogstavet er gemt i en sætningsstart. Vælg »Til teksten«, og vis, hvor sætningen begynder.");
    const c=f.a[i].word[0];f.entry+=f.entry?c.toLowerCase():c.toUpperCase();save();draw();$('[data-letter="'+i+'"]').focus({preventScroll:true});
  }
});
main.addEventListener("keydown",e=>{
  if(e.target.dataset.word===undefined||e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.key,i=Number(e.target.dataset.word);
  if(k==="ArrowRight"||k==="ArrowLeft"){e.preventDefault();focusWord(i+(k==="ArrowRight"?1:-1));return;}
  const symbol=({a:"Aa",A:"Aa",Enter:"¶",Delete:"∅",Backspace:"∅",".":".",",":",","?":"?"})[k];
  if(symbol){e.preventDefault();edit(i,symbol);}
});
main.addEventListener("input",e=>{
  if(e.target.id!=="writing")return;
  const l=s.logs[Number(view.slice(4))];
  l.text=e.target.value;l.saved=false;l.reviewed=false;$("#confirm").replaceChildren();report("");save();
});
const selected=readRaw(activeKey);
const previous=selected?.startsWith("fyroen:v3:")?readSlot(selected):null;
if(previous?.run?.config&&C.slot(previous.run.config)===selected)choose(previous.run.config);
else lobby();
})();
