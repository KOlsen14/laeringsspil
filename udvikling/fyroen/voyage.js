(function(root){
  "use strict";
  const {places,finale,notes,lake,secrets} = root.Island || require("./island.js");
  const engine = root.TekstEngine || require("./engine.js");
  const all = [...places,lake,finale,...secrets];
  function tokens(text) {
    const p = engine.parseText(text);
    return p.words.map((word,i)=>({word,mark:p.punctuationAfter[i],br:p.paragraphStarts.includes(i+1)}));
  }
  const raw = p => tokens(p.text.toLowerCase()).map(t=>({...t,mark:"",br:false}));
  const join = a => a.map(t=>t.word+t.mark+(t.br?"\n\n":" ")).join("").trim();
  const variants = p => [p.text,...(p.variants||[])];
  function check(p,a){
    const val=engine.validateContextText(join(raw(p)),join(a),variants(p));
    if(!val.validAttempt) return val;
    val.solved=variants(p).includes(join(a));
    val.yellow=val.solved && join(a)!==p.text && a.filter(t=>t.mark===",").length>tokens(p.text).filter(t=>t.mark===",").length;
    return val;
  }
  function hint(p,a,detail){
    const v=check(p,a);
    if(v.solved) return "Teksten er klar. Gå videre til gåden.";
    const e=v.errors[0];
    if(!e || !v.validAttempt) return "Hent teksten igen via »Forfra«.";
    const i=e.index, target=tokens(v.closestVariant), t=target[i];
    if(e.type==="paragraph"){
      if(a[i-1]?.br) return "Fjern afsnitsskiftet efter »"+a[i-1].word+"« med ¶. Vælg et nyt sted, hvor beskeden skifter fokus.";
      return "Brug ¶ efter »"+target[i-1].word+"« for at dele beskeden i to afsnit.";
    }
    const where="Se på »"+a[i].word+"«"+(a[i+1]?" før »"+a[i+1].word+"«":" sidst i teksten")+". ";
    if(e.type==="capital"){
      const name=["Maja","Fyrøen"].includes(t.word);
      return where+(detail?"Vælg Aa, så der står »"+t.word+"«.":name?"Hvordan skriver man et navn?":t.word==="I"?"Her taler du til flere personer. Hvordan skrives stedordet I?":"Begynder en sætning her? Tjek det første bogstav.");
    }
    if(detail) return where+(t.mark?"Sæt "+({".":"punktum",",":"komma","?":"spørgsmålstegn"})[t.mark]+" efter ordet.":"Fjern tegnet efter ordet.");
    return where+(!t.mark?"Hører ordene så tæt sammen, at tegnet kan undværes?":e.subtype==="start-comma"?"Her begynder en ledsætning. Husk startkomma.":t.mark===","?p.rule:t.mark==="?"?"Hvilket tegn afslutter et direkte spørgsmål?":"Hvor slutter denne sætning?");
  }
  function fresh(){
    return {player:{x:50,y:71},clues:[],mystery:false,areas:Object.fromEntries(all.map(p=>[p.id,{a:raw(p),switchOn:false,seen:[],player:{x:50,y:89},found:false,opened:false,decoded:false,entry:"",tries:0}])),
      logs:notes.map(()=>({text:"",reviewed:false,saved:false})), panel:{}, tuned:false, phrase:null, reason:null, confirmed:false, calling:false,negation:null,lastFind:null,sent:false};
  }
  const done=(s,p)=>s.areas[p.id].found && s.areas[p.id].decoded && !s.areas[p.id].pending && check(p,s.areas[p.id].a).solved;
  const count=s=>places.filter(p=>done(s,p)).length;
  const unlocked=(s,p)=>p===lake?count(s)>=2:!p.secret||
    (s.clues.includes(p.id)&&done(s,places.find(q=>q.id===p.needs)));
  const evidence=(s,p)=>unlocked(s,p)&&done(s,p);
  // To oplysninger hører til observationen, men skal ikke med i det nye kald.
  const signals=[{id:"oldtime",answer:"21"},places[0],places[1],places[3],{id:"facing",answer:"øst"},places[2]];
  const dialed=s=>count(s)===4 && places.every(p=>s.panel[p.id]===p.answer);
  const matched=s=>s.phrase===finale.correct && s.reason===finale.reason;
  const united=s=>s.confirmed && matched(s);
  function analyze(i,text){
    const result=engine.analyzeTransfer(text,notes[i]);
    const paragraphs=text.trim().split(/\n\s*\n/);
    if(paragraphs.some(a=>!/\p{L}/u.test(a)||!/[.!?]$/.test(a.trim()))||engine.parseText(text).words.filter(w=>/\p{L}/u.test(w)).length<result.sentences*2){
      result.passed=false;
      result.questions.unshift("Kan du give hver tanke lidt mere indhold og afslutte hvert afsnit med et tegn?");
    }
    if(result.passed) result.questions=result.questions.filter(q=>!q.startsWith("Strukturen passer"));
    if(/(^|[.!?]\s+)\p{Ll}/u.test(text.trim())) result.questions.push("Begynder dine sætninger med stort?");
    if(/\b(?:fyrøen|maja)\b/u.test(text)) result.questions.push("Skal stednavnet eller bådens navn begynde med stort?");
    // Undgå at forveksle infinitivmærket i fx »at vente« med en ledsætning.
    if(/[\p{L}\d]\s+(?:(?:fordi|når|hvis|som|mens|selvom|da)\s|at\s+(?:jeg|du|vi|de|han|hun|den|det|båden|maja|fyret|tågen|lyset|vagten)\b)/iu.test(text))
      result.questions.push("Er der en ledsætning her, og hvor skal startkommaet i så fald stå?");
    if(result.passed) result.questions.push(notes[i].ask);
    return result;
  }
  const ready=s=>dialed(s)&&s.tuned&&united(s)&&check(finale,s.areas.light.a).solved &&
    notes.every((n,i)=>s.logs[i].saved && s.logs[i].reviewed && analyze(i,s.logs[i].text).passed);
  function restore(data){
    const s=fresh();
    if(!data) return s;
    for(const p of all){
      const f=data.areas?.[p.id], a=s.areas[p.id];
      if(!f || !Array.isArray(f.a)|| f.a.length!==a.a.length || !a.a.every((t,i)=>{
        const u=f.a[i];
        return u && [t.word,t.word[0].toUpperCase()+t.word.slice(1)].includes(u.word) && ["",",",".","?"].includes(u.mark) && typeof u.br==="boolean" && (!u.br||i<a.a.length-1);
      })) continue;
      if(p.secret)a.unsealed=f.unsealed===true;
      a.a=f.a; a.found=f.found===true&&(!p.secret||a.unsealed); a.opened=!!f.opened && a.found;
      // Ældre spil kan fortsætte fra en allerede åbnet tekst.
      a.switchOn=f.switchOn===true||a.found||p===finale&&!!data.tuned;
      a.repaired=a.switchOn||places.includes(p)&&f.repaired===true;
      a.seen=[0,1,2].filter(i=>Array.isArray(f.seen)&&f.seen.includes(i));
      if(Number.isFinite(f.player?.x)&&Number.isFinite(f.player?.y))a.player={x:f.player.x,y:f.player.y};
      a.tries=Number.isInteger(f.tries)?Math.min(3,Math.max(0,f.tries)):0;
      a.entry=typeof f.entry==="string" && /^[\p{L}\d]{0,4}$/u.test(f.entry)?f.entry:"";
      a.decoded=a.opened && a.entry===p.answer && f.decoded===true;
      a.pending=a.decoded&&f.pending===true;
      const piece=data.panel?.[p.id];
      if(places.includes(p)&&signals.some(o=>o.answer===piece)&&!Object.values(s.panel).includes(piece))s.panel[p.id]=piece;
    }
    if(Number.isFinite(data.player?.x)&&Number.isFinite(data.player?.y))s.player={x:data.player.x,y:data.player.y};
    s.clues=secrets.filter(p=>Array.isArray(data.clues)&&data.clues.includes(p.id)).map(p=>p.id);
    s.mystery=data.mystery===true&&secrets.every(p=>evidence(s,p));
    s.tuned=dialed(s)&&!!data.tuned;
    s.areas.light.opened=s.tuned&&!!data.areas?.light?.opened&&check(finale,s.areas.light.a).solved;
    if(s.areas.light.opened){s.phrase=data.phrase;s.reason=data.reason;s.confirmed=!!data.confirmed&&matched(s);}
    s.logs.forEach((log,i)=>{
      const old=data.logs?.[i];
      if(typeof old?.text!=="string") return;
      log.text=old.text;
      log.reviewed=!!old.reviewed && analyze(i,log.text).passed;
      log.saved=log.reviewed&&!!old.saved;
    });
    s.sent=!!data.sent && ready(s);
    s.calling=!s.sent && data.calling===true && ready(s);
    if((s.calling||s.sent)&&[0,1].includes(data.negation))s.negation=data.negation;
    if(places.some(p=>p.id===data.lastFind&&done(s,p)))s.lastFind=data.lastFind;
    return s;
  }
  const api={all,signals,tokens,raw,join,check,hint,fresh,done,unlocked,evidence,count,dialed,matched,united,analyze,ready,restore};
  if(typeof module!=="undefined") module.exports=api;
  root.Voyage=api;
})(globalThis);
