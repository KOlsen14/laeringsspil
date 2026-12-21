(function(root){
"use strict";
const C=Crew, $=q=>document.querySelector(q);
const names={port:"Færgelejet",glass:"Drivhuset",mast:"Radiomasten",boat:"Bådhuset",lake:"Skovsøen",cave:"Grotten",hide:"Udkigget",light:"Fyret"};
const clues={
  port:"Er »at« i »at trække« starten på en ledsætning? Læs den del op, der siger hvornår.",
  glass:"Læs vejledningen højt. Lad din makker vise, hvor betingelsen slutter, før du sætter kommaet.",
  mast:"Find ordet, der indleder en betingelse. Hvilken kontakt opfylder den?",
  boat:"Læs én helsætning hver. Hvem har lagt hvad i hvilken lomme?",
  lake:"Hvilken del af beskeden forklarer, hvornår lyset bliver stærkere?",
  cave:"Hvad ved den, der har skrevet beskeden? Læs hele svaret op for din makker.",
  hide:"Find det ord, der betyder, at I skal fortsætte frem til et bestemt øjeblik.",
  light:"Hvad skal være gjort, inden I sender? Hvem skal vente, når båden svarer?"
};
const glyph={
  solo:"M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M16 8l-3 5-5 3 3-5z",
  pair:"M9 10a3 3 0 1 1 0-6 3 3 0 0 1 0 6M2 20v-2a7 5 0 1 1 14 0v2M16 4q6 3 0 6m2 3q5 1 4 7",
  race:"M9 2h6M12 2v3M12 6a8 8 0 1 1 0 16 8 8 0 1 1 0-16M12 14l3-4M18 7l2-2",
  star:"M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${glyph[k]}"/></svg>`;
const copy={solo:"Gå på opdagelse i eget tempo.",pair:"To spillere, én computer. Byt roller efter hver bane.",race:"Spil alene eller sammen med faste banetider."};
function setup(root,previous,read,begin){
  let base=C.settings(previous),mode=base.mode,team=base.pair;
  root.innerHTML=`<section class="launch">
    <div class="poster">
      <img src="fyroen.png" alt="Fyrøen ved nattetide">
      <div class="cap">Tekstværkstedet &nbsp; / &nbsp; Kapitel 01</div>
      <div><h1>Signalet fra <br>Fyrøen</h1>
      <p>En båd kalder fra tågen. Læs de skjulte beskeder, find fire spor, og få båden sikkert hjem.</p></div>
    </div>
    <div class="pick-mode"><h2>Vælg spilform</h2>
      <div class="modes">${Object.keys(C.titles).map(k=>`<button type="button" data-mode="${k}">${icon(k)}<span>${C.titles[k]}<small>${copy[k]}</small></span><i></i></button>`).join("")}</div>
      <form id="enrol">
        <fieldset id="size"><legend>Hvor mange spiller?</legend><button type="button" data-size="1">Én spiller</button><button type="button" data-size="2">Makkerpar</button></fieldset>
        <div class="players">
          <label><span id="label-a">Kaldenavn</span><input id="crew-a" maxlength="16" autocomplete="off" placeholder="Ræv" value="${base.names[0]}" required></label>
          <label id="player-b">Spiller 2<input id="crew-b" maxlength="16" autocomplete="off" placeholder="Ugle" value="${base.names[1]||"Ugle"}"></label>
        </div>
        <small>Brug kaldenavne. Gentag navnene i samme rækkefølge og samme spilform for at fortsætte.</small>
        <p id="team-info"></p>
        <details id="time-options"><summary id="time-summary"></summary><div id="times"></div>
        <small>Uret tæller inde på banen. Kort, noter og andre baner har pause. Tiden låses ved første besøg. Ved nul kan du fortsætte uden tidsbonus.</small></details>
        <p id="enrol-status" role="status"></p>
        <button id="sail" class="primary wide">Start eventyret</button>
      </form>
    </div>
  </section>`;
  const form=$("#enrol"),a=$("#crew-a"),b=$("#crew-b");
  let config;
  const drafts=new Map(),preferences={};
  function summary(){
    const n=config.timed.length;
    $("#time-summary").textContent=mode==="race"?"Banetider · alle 8 baner":(n===0?"Uden ur · vælg tid pr. bane":n===8?"Med ur · alle 8 baner":"Med ur · "+n+" af 8 baner");
  }
  function update(){
    const duo=mode==="pair"||mode==="race"&&team;
    for(const btn of root.querySelectorAll("[data-mode]"))btn.setAttribute("aria-pressed",btn.dataset.mode===mode);
    $("#size").hidden=mode!=="race";
    for(const btn of root.querySelectorAll("[data-size]"))btn.setAttribute("aria-pressed",Number(btn.dataset.size)===(duo?2:1));
    $("#player-b").hidden=!duo;
    $("#label-a").textContent=duo?"Spiller 1":"Kaldenavn";
    $("#team-info").textContent=duo?"Opdageren styrer figuren. Kodeknækkeren læser ledetråden og retter teksten.":"";
    const clean=x=>x.value.trim().replace(/ +/g," ");
    config=C.settings({mode,pair:duo,names:[clean(a),clean(b)]});
    const invalid=[a,...duo?[b]:[]].some(x=>!clean(x)||clean(x)!==C.settings({names:[clean(x)]}).names[0]);
    const same=duo&&clean(a).toLowerCase()===clean(b).toLowerCase();
    const old=read(C.slot(config));
    const saved=old?.run?C.settings(old.run.config).timed:config.timed;
    const draft=drafts.get(C.slot(config))??(!old?preferences[mode]:null);
    config.timed=C.ids.filter(id=>(mode==="race"||old?.run?.stages?.[id]?saved:draft??saved).includes(id));
    const locked=id=>mode==="race"||!!old?.run?.stages?.[id];
    $("#times").innerHTML=`${C.ids.map(id=>`<label><input type="checkbox" data-time="${id}" ${locked(id)?"disabled":""} ${config.timed.includes(id)?"checked":""}><span>${names[id]}</span> ${C.durations[id]} min.</label>`).join("")}`;
    summary();
    $("#enrol-status").textContent=invalid?"Brug bogstaver, tal, mellemrum og bindestreg.":same?"Vælg to forskellige kaldenavne.":old?"Et gemt spil er klar.":"";
    $("#sail").disabled=invalid||same;
    $("#sail").textContent=old?"Fortsæt spillet →":mode==="pair"?"Start makkermission →":mode==="race"?"Start kapløbet →":"Start eventyret →";
  }
  root.querySelectorAll("[data-mode]").forEach(btn=>btn.onclick=()=>{mode=btn.dataset.mode;update();});
  root.querySelectorAll("[data-size]").forEach(btn=>btn.onclick=()=>{team=btn.dataset.size==="2";update();});
  form.oninput=e=>{
    if(e.target.dataset.time){
      config.timed=Array.from(root.querySelectorAll("[data-time]:checked"),el=>el.dataset.time);
      drafts.set(C.slot(config),config.timed);preferences[mode]=config.timed;summary();
    }else update();
  };
  form.onsubmit=e=>{e.preventDefault();if(!$("#sail").disabled)begin(config);};
  update();
}
function head(run,p,editing){
  const cfg=run.config,[op,code]=C.roles(run);
  const st=p&&run.stages[p.id];
  const badge=cfg.pair?`<button data-crew="roles" class="crew-hands" aria-label="Se roller og makkerspor" title="Se roller og makkerspor">
    <span class="${!editing?"turn":""}">${op} <small>Opdager</small></span><i>⇄</i>
    <span class="${editing?"turn":""}">${code} <small>Kodeknækker</small></span>
    </button>`:`<span class="call-name">${cfg.names[0]}</span>`;
  return `<button data-crew="start" class="switch-mode" title="Skift spil eller kaldenavn">${icon(cfg.mode)} ${C.titles[cfg.mode]} ▾</button>${badge}
    ${st&&!st.result&&st.limit?`<span class="countdown" title="Tid tilbage">${icon("race")} <b id="remain" role="timer"></b></span>`:""}
    <button class="points" data-crew="records" title="Se point og rekorder">${icon("star")} ${C.total(run)} point <small>Rekorder</small></button>`;
}
function roleCard(run,p){
  const [op,code]=C.roles(run);
  return `<p><b>${op} · Opdager</b><br>Styr figuren, undersøg tingene, og fortæl din makker, hvad du ser.</p>
    <p><b>${code} · Kodeknækker</b><br>Læs højt, forklar dit valg af tegn, og tag over ved tastaturet, når teksten skal rettes.</p>
    ${p&&!run.stages[p.id]?.result?`<blockquote>${clues[p.id]}</blockquote>`:""}
    <p>I bytter roller, hver gang I har løst en bane. Jeres point og rekorder er fælles.</p>`;
}
function award(run,id){
  const st=run.stages[id],r=st.result;
  if(r.legacy)return '<p class="lesson">Gennemført i den tidligere beta uden point.</p>';
  const [op,code]=C.roles(run);
  return `<div class="award"><div><strong>${r.total} / ${st.limit?1000:900} point</strong> ${r.best?"· Ny rekord":""}</div>
    <small>Grammatik ${r.g} · Læsning ${r.read} · Gåde ${r.puzzle}${st.limit?" · Tid +"+r.speed:""}</small>
    ${run.config.pair?`<p><b>Roller til næste bane</b><br>${op} er Opdager. ${code} er Kodeknækker.</p>`:""}
    ${id==="light"?`<p>Hovedmission · ${C.total(run,true)} point${run.runBest?" · Ny rekord":""}</p>`:""}
    <button class="bare" data-crew="records">Vis rekorder →</button></div>`;
}
function records(run){
  const cfg=run.config;
  const best=key=>{
    const v=run.records[key];
    return v?v.total+" p"+(key.endsWith(":ur")?" · "+C.format(v.ms):""):"—";
  };
  const full=C.mainIds.every(id=>run.stages[id]?.result);
  return `<p>${cfg.names.join(" & ")} · ${C.titles[cfg.mode]} · ${C.total(run)} point i dette spil</p>
  <div class="scoretable"><table><thead><tr><th>Bane</th><th>Nu</th><th>Uden ur</th><th>Med ur</th></tr></thead><tbody>
  ${[...C.mainIds,"lake","cave","hide"].map(id=>`<tr><th>${names[id]}</th><td>${run.stages[id]?.result?.total??"—"}</td><td>${best(id+":fri")}</td><td>${best(id+":ur")}</td></tr>`).join("")}</tbody></table></div>
  <p>Hovedmission · ${C.total(run,true)} point${full?" · Bedst med samme tidsvalg "+best(C.seriesKey(run)):""}. De tre ekstrasteder tæller kun med i spillets samlede point.</p>
  <details><summary>Sådan får I point</summary><p>Når en bane er løst, får du op til 600 for grammatik, 200 for læsning og 100 for gåden. Hvert forkert tjek reducerer den mulige del med henholdsvis 30, 40 eller 20 point. Korrektur giver mindst 300, når du har rettet færdig. Hints koster intet.</p><p>Med ur får du desuden op til 100 point efter den del af tiden, der er tilbage. Ved samme pointtal tæller den hurtigste tid. Uden ur er maksimum 900. Et genbesøg giver ingen nye point.</p></details>
  <button data-crew="again">Nyt forsøg · behold rekorder</button>`;
}
root.Lobby={setup,head,roleCard,award,records,clues};
})(globalThis);
