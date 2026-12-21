import assert from "node:assert/strict";
export async function runIsland(cdp,shot){
  const shortcut=process.argv.includes("--short");
  const livFirst=!shortcut&&process.argv.includes("--liv");
  const run=async expression=>{
    const r=await cdp.send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    return r.result.value;
  };
  const load=async()=>{
    for(let i=0;i<60;i++){
      if(await run('!!document.querySelector(".pin") && document.readyState==="complete"'))return;
      await new Promise(resolve=>setTimeout(resolve,80));
    }
    throw Error("Kortet mangler");
  };
  const resize=async(width,height)=>{
    await cdp.send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<700});
    assert.ok(await run("document.documentElement.scrollWidth <= document.documentElement.clientWidth && innerWidth === "+width));
  };
  const mode=shortcut?"solo":livFirst?"race":"pair";
  for(let i=0;i<80&&!await run("!!document.querySelector('#sail')");i++)await new Promise(resolve=>setTimeout(resolve,70));
  if(shot){await resize(1366,800);await shot("welcome");}
  await run("document.querySelector('[data-mode="+mode+"]').click()");
  if(mode==="pair"){
    await run("document.querySelector('#time-options').open=true;document.querySelector('[data-time=mast]').click()");
    assert.ok(await run(`(()=>{const a=document.querySelector("#crew-a");a.value="Odder";a.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-mode=pair]').click();return document.querySelector('[data-time=mast]').checked})()`));
    if(shot){await shot('pair');await resize(390,844);await shot('pair-phone');}
  }
  await run("document.querySelector('#sail').click()");
  await load();
  assert.ok(await run('document.querySelector(".atlas img").naturalWidth>0'), "Kortet mangler i browseren");
  assert.ok(await run('getComputedStyle(document.querySelector(".atlas")).height!=="0px"'));
  if(shot){
    await resize(1440,900);await shot("desktop");await resize(1366,768);await shot("laptop");
    await resize(390,844);await shot("mobile");
  }
  await resize(320,760);
  const helpers=`
    const el=q=>document.querySelector(q);
    const click=q=>{const b=el(q);if(!b||b.disabled)throw Error(q+" mangler på "+document.body.innerText.slice(-340));b.click()};
    const act=k=>click('[data-act="'+k+'"]');
    const go=k=>click('[data-go="'+k+'"]');
    const check=(v,msg)=>{if(!v)throw Error(msg+" "+document.body.innerText.slice(-340))};
    const word=(i,t)=>{click('[data-tool="'+t+'"]');click('[data-word="'+i+'"]')};
    const solve=(p,start=0)=>{
      const ts=Voyage.tokens(p.text);
      for(let i=start;i<ts.length;i++){
        const t=ts[i];
        if(t.word!==t.word.toLowerCase())word(i,'Aa');
        if(t.mark)word(i,t.mark);
        if(t.br)word(i,'¶');
      }
    };
    const prop=i=>click('[data-prop="'+i+'"]');
    const comma=i=>click('[data-comma="'+i+'"]');
    const investigate=id=>{
      const r=Rooms.rooms[id];
      check(document.querySelectorAll('.prop').length===3,"Genstande mangler");
      prop(r.goal);check(!el('[data-enter]'),"Hovedspor åbent for tidligt");
      if(id!=="light"){prop(3-r.goal-r.key);check(!el('[data-enter]'),"Ekstra genstand åbnede hovedspor");}
      prop(r.key);if(el("[data-comma]")){
        if(el(".crew-hands"))check(el(".crew-hands .turn").innerText.includes("Kodeknækker")&&el(".duo-cue"),"Kodeknækkerens tur mangler");
        comma(0);check(el('[data-comma]'),"Forkert komma accepteret");width();
      comma(r.after);}
      if(r.mechanism){
        if(el(".crew-hands"))check(el(".crew-hands .turn").innerText.includes("Opdager")&&el('.pass'),"Tastaturet mangler at skifte hænder");
        const press=i=>click('[data-handle="'+i+'"]');
        press((r.mechanism.answer+1)%3);check(!el('.awake')&&el('#response').textContent,"Forkert handling gav adgang");
        press(r.mechanism.answer);
      }
      check(el('.awake'),"Genstand reagerede ikke");prop(r.goal);click('[data-enter]');
    };
    const writeNote=i=>{
      const t=['Jeg fandt et bånd. Hvem kalder på os?','Jeg læste logbogen. Jeg tror, at vi hørte Maja. Vi skal prøve igen senere.','Vi så et lys. Vi hørte et kald.\\n\\nDerfor ventede vi. Båden kom tilbage.'][i];
      go('note'+i);width();act('review');check(!el('[data-act="log"]'),'Tom note accepteret');
      el('textarea').value=t;el('textarea').dispatchEvent(new Event('input',{bubbles:true}));act('review');act('log');
    };
    const width=()=>check(document.documentElement.scrollWidth<=innerWidth,"Overflow");
  `;
  async function solveMystery(){
    await step(`
      check(el('.pin[data-go=cave]')&&!el('.pin[data-go=hide]'),'Forkert oplåsning');
      click('[data-person=noa]');click('[data-reply=task]');click('[data-reply=word3]');click('[data-reply=bye]');
      check(el('.pin[data-go=hide]'),'Udkigget mangler');width();
    `);
    if(shot)await shot('sites');
    for(const [i,p] of ["cave","hide"].entries()){
      if(shot)await resize(i?390:1100,850);
      await step("go('"+p+"');act('lockopen');check(!el('.floor'),'Tom lås');");
      await step(i?"act('lockup');act('lockup');":"act('lock3');act('lock1');act('lock4');");
      await step("act('lockopen');check(!el('[data-word]'),'Forkert genstand accepteret');width()");
      if(shot)await shot(p);
      await step("investigate('"+p+"');solve(Island.secrets["+i+"]);act('check');act('lake"+(i+1)+"');act('decode');go('kort');width();");
    }
    await step(`
      click('[data-person=liv]');click('[data-reply=listen]');click('[data-reply=pick2]');click('[data-reply=pick1]');click('[data-reply=bye]');
    `);
  }
  const step=code=>run("(()=>{"+helpers+code+"})()");
  if(!shortcut){
    const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    const key=async(type,key)=>cdp.send("Input.dispatchKeyEvent",{type,key});
    await key("keyDown","ArrowLeft");await pause(225);await key("keyUp","ArrowLeft");await pause(80);
    await step("check(parseFloat(el('#walker').style.left)<50,'Figuren står stille')");
    const point=await run('(()=>{const r=document.querySelector("[data-person=ida]").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    for(const type of ["mousePressed","mouseReleased"])await cdp.send("Input.dispatchMouseEvent",{...point,type,button:"left",clickCount:1});
    for(let i=0;i<60&&!await run('document.querySelector("dialog").open');i++)await pause(60);
    await step(`
      check(el('dialog').open,'Gåturen til Ida');click('[data-reply=story]');click('[data-reply=task]');
      click('[data-reply=word0]');check(el('[data-reply=word1]'),'Forkert placering accepteret');
      click('[data-reply=word1]');click('[data-reply=bye]');
      check(!el('.pin[data-go=cave]'),'Grotten er åbnet uden billet');
    `);
    await key("keyDown","e");await key("keyUp","e");
    await step("check(el('dialog').open,'E åbner ikke samtalen');click('[data-reply=bye]');width();");
  }
  if(!shortcut){
    await resize(1100,850);await step("go('boat')");
    const hold=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    await cdp.send("Input.dispatchKeyEvent",{type:"keyDown",key:"ArrowRight"});
    await hold(135);await cdp.send("Input.dispatchKeyEvent",{type:"keyUp",key:"ArrowRight"});await hold(80);
    await step("check(parseFloat(el('#walker').style.left)>50,'Ingen tastaturbevægelse i rummet')");
    const xy=await run('(()=>{const r=document.querySelector("[data-prop]").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    for(const type of ["mousePressed","mouseReleased"])await cdp.send("Input.dispatchMouseEvent",{...xy,type,button:"left",clickCount:1});
    for(let i=0;i<60&&!await run('!!document.querySelector("[data-comma]")');i++)await hold(65);
    await step("check(el('[data-comma]')&&parseFloat(el('#walker').style.left)<21,'Gåtur til vesten fejlede');go('kort')");
  }
  if(shot){
    await resize(1366,768);await step("go('glass');prop(1);comma(6)");await shot('cords');await step("go('kort')");await resize(1440,920);await step("go('boat');prop(0)");await shot('interior');
    await resize(390,844);await shot('room-mobile');await step("go('kort')");await resize(320,760);
  }
  await step(`
    go('light');check(!el('.floor')&&!el('[data-word]'),'Fyret åbent for tidligt');go('kort');
    go('mast');check(!!el('#remain')===${!shortcut},"Ur mangler");investigate('mast');
    width();act('check');check(!el('[data-act="early"]'),'Tom tekst gav adgang');
    word(0,'Aa');act('room');check(el('.floor'),'Mangler vejen ud');click('[data-enter]');check(el('[data-word]').innerText==='Kan','Ord tabt ved returbesøg');go('kort');
  `);
  if(shot){await resize(1150,860);await step("go('mast');click('[data-enter]')");await shot('edit');await step("go('kort')");}
  await cdp.send("Page.reload");
  await new Promise(resolve=>setTimeout(resolve,300));await load();
  await resize(390,844);
  await step(`
    go('mast');click('[data-enter]');check(el('[data-word]').innerText==='Kan','Kladde tabt');
    word(0,'Aa');solve(Island.places[2]);act('check');act('plus');act('decode');
    check(el('[data-act="plus"]'),'Forkert ur accepteret');act('plus');act('decode');width();
    check(el('.award')&&el('.award').innerText.includes('Gåde 80'),'Gådefejl tælles forkert');check(!el('#remain'),'Uret blev ikke stoppet');if("${mode}"==="pair")check(el('.crew-hands span').innerText.includes('Ugle'),'Roller ikke byttet');
    check(el('[data-go=note0]'),'Første note ikke vist');if(!${shortcut})writeNote(0);else go('kort');
    go('boat');investigate('boat');for(const i of [0,2,4,8])word(i,'Aa');
    act('check');act('early'); for(const i of [0,2,4,8]) click('[data-letter="'+i+'"]');
    check(document.querySelectorAll('[data-letter] mark').length===4,'Skjulte bogstaver mangler');act('decode');check(el('[data-word]'),'Delvis tekst blev godkendt');
    for(const i of [1,3,7,11])word(i,'.');go('kort');
    check(!el('.pin[data-go=boat]').classList.contains('won'),'Ubekræftet kladde frigav point');
  `);
  await cdp.send('Page.reload');await new Promise(resolve=>setTimeout(resolve,300));await load();
  await step(`
    go('boat');click('[data-enter]');act('check');
    check(el('.award')&&el('.award').textContent.includes('Grammatik'),'Tabte point efter afbrydelse');go('kort');
    if(!${shortcut||livFirst}){go('lake');investigate('lake');solve(Island.lake);act('check');act('lake0');act('decode');check(el('[data-act="decode"]'),'Forkert fortolkning');act('lake1');act('decode');go('kort');}
    go('glass');investigate('glass');solve(Island.places[1]);act('check');act('dirnord');act('decode');if(!${shortcut})writeNote(1);else go('kort');
    go('port');investigate('port');solve(Island.places[0]);act('check');act('key3');act('key1');act('key4');act('decode');if(!${shortcut})writeNote(2);else go('kort');
    check(document.querySelectorAll('.won').length===${shortcut||livFirst?4:5},'Mangler spor');
  `);
  if(livFirst)await solveMystery();
  await step(`
    go('light');investigate('light');width();
    if(${shortcut}){
      check(!el('[data-act=tune]'),'Noter sprunget over');
      for(const i of [0,1,2])writeNote(i);
    }
    act('tune');check(!el('[data-word]'),'Tom sender');['boat','port','facing','oldtime'].forEach(id=>act('in'+id));act('tune');
    check(el('#feedback').textContent.includes('gartneren'),'Forkert retning accepteret');
    act('outglass');act('inglass');act('tune');
    check(el('#feedback').textContent.includes('optagelsen'),'Optagelsestid accepteret');
    act('outmast');act('inmast');act('tune');
    solve(Island.finale);word(2,',');act('check');check(el('[data-word]'),'Fejl i finalen tilladt');word(2,'.');act('check');
    act('phrase0');act('reason2');act('combine');check(el('[data-act="combine"]'),'Forkert sætning');
    act('phrase1');act('combine');
    check(el('[data-act="send"]'),'Kaldet er ikke klar efter tre noter');
    act('send');width();
    if(${shortcut}){
      check(!el('.last-call'),'Uden bevis');act('room');prop(2);act('rejoin');
    }
    if(${livFirst})check(document.body.innerText.includes("Liv peger"),'Livs spor mangler ved nødkald');
    check(el('.last-call')&&!el('.safe'),'Nødkald afsluttet uden svar');
    act('reply');check(el('.last-call'),'Tom besked sluppet igennem');
    act('neg1');act('reply');check(el('.last-call')&&el('#feedback').textContent,'Forkert negation');
  `);
  if(shot){await resize(390,844);await shot('rescue-mobile');await resize(1366,768);await shot('rescue');}
  await cdp.send('Page.reload');await new Promise(resolve=>setTimeout(resolve,300));await load();
  await step(`
    go('light');click('[data-enter]');check(el('[data-act=neg1]').getAttribute('aria-pressed')==='true','Placeringen blev glemt');
    act('neg0');act('reply');check(el('.safe'),'Båden blev ikke reddet');check(document.body.innerText.includes('Svar fra Maja'.toUpperCase())||document.body.innerText.includes('Svar fra Maja'),'Slutning mangler');width();
  `);
  assert.equal(await run('document.body.innerText.includes("Vi kunne ikke se revet")'),shortcut||livFirst);
  await cdp.send("Page.reload");await new Promise(resolve=>setTimeout(resolve,350));await load();
  assert.equal(await run('document.querySelectorAll(".won").length'),shortcut?5:livFirst?7:6);
  if(!shortcut){
    if(!livFirst)await solveMystery();
    await cdp.send("Page.reload");await new Promise(resolve=>setTimeout(resolve,350));await load();
    await step("go('light');click('[data-enter]');check(document.body.innerText.includes('Livs røde mærke'),'Ekstra slutning mangler')");
    console.log("Bevægelse, samtaler, startkomma, to skjulte rum og beviser samt ekstra slutning bestået.");
  }
  await step("go('kort');click('[data-crew=records]');check(el('.scoretable').innerText.includes(' p'),'Ingen rekorder');width()");
  if(shot)await shot('records');
  await step(`
    click('[data-crew=again]');act('reset');
    check(!el('.won')&&el('.points').textContent.includes('0 point'),'Nyt forsøg');
    click('[data-crew=records]');check(el('.scoretable').innerText.includes(' p'),'Tabt rekord efter nyt forsøg');
    click('.close');click('[data-crew=start]');click('[data-mode=race]');click('[data-size="2"]');click('#sail');go('port');
    check(el('.crew-hands')&&el('#remain'),'Kapløb som par');width();
    click('[data-crew=roles]');check(el('#modal').innerText.includes('Kodeknækker'),'Makkerspor mangler');click('.close');
    const before=Date.now.bind(Date);Date.now=()=>before()+310000;
    prop(0);check(el('#remain').textContent.includes('0:00'),'Udløb mangler');
    investigate('port');solve(Island.places[0]);act('check');act('key3');act('key1');act('key4');act('decode');
    check(el('.award').innerText.includes('Tid +0'),'Udløb blokerede for adgang eller gav bonus');
    Date.now=before;
    click('[data-crew=start]');click('[data-mode=solo]');click('#sail');
    check(!el('.won')&&!el('.crew-hands'),'Spilformer blandet sammen');
    click('[data-crew=start]');click('[data-mode=race]');click('[data-size="2"]');click('#sail');
    check(el('.pin[data-go=port]').classList.contains('won'),'Gemt kapløb kunne ikke genoptages');
  `);
  console.log(mode+" · tid, afslutning, genstart og rekorder OK");
  console.log("Økort, 4 steder i fri rækkefølge, indlæsning, delvis løsning, rettelser, sender, 3 noter og slutning bestået.");
}
