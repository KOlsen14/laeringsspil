(function(root){
"use strict";
const V=root.Voyage||require("./voyage");
const durations={port:5,glass:7,mast:8,boat:8,lake:6,cave:10,hide:10,light:12};
const ids=Object.keys(durations);
const mainIds=["port","glass","mast","boat","light"];
const titles={solo:"Eventyr",pair:"Makkermission",race:"Kapløbet"};
function name(t){
  return typeof t==="string"?t.trim().replace(/\s+/g," ").replace(/[^\p{L}\d -]/gu,"").slice(0,16).trim():"";
}
function settings(d={}){
  const mode=Object.hasOwn(titles,d.mode)?d.mode:"solo";
  const pair=mode==="pair"||mode==="race"&&!!d.pair;
  const names=[name(d.names?.[0])||"Ræv"];
  if(pair)names.push(name(d.names?.[1])||"Ugle");
  const timed=mode==="race"?ids.slice():ids.filter(id=>Array.isArray(d.timed)&&d.timed.includes(id));
  return {mode,pair,names,timed};
}
function slot(d){
  const cfg=settings(d);
  return "fyroen:v3:"+cfg.mode+":"+cfg.names.map(t=>t.toLocaleLowerCase("da")).join("+");
}
function fresh(config,records={}){
  return {config:settings(config),stages:{},records,turn:0,runBest:false};
}
function start(run,id,now){
  if(!ids.includes(id))return;
  const st=run.stages[id]??={limit:run.config.timed.includes(id)?durations[id]*60000:0,
    elapsed:0,since:null,miss:[0,0,0],result:null};
  if(!st.result&&st.since===null)st.since=now;
  return st;
}
function elapsed(st,now){
  return st.elapsed+(st.since===null?0:Math.max(0,now-st.since));
}
function pause(st,now){
  if(st){st.elapsed=elapsed(st,now);st.since=null;}
}
function remaining(st,now){return Math.max(0,st.limit-elapsed(st,now));}
function format(ms){
  const sec=Math.ceil(ms/1000);
  return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
}
function miss(run,id,kind){
  const st=run.stages[id];
  if(st&&!st.result&&st.since!==null&&[0,1,2].includes(kind))st.miss[kind]++;
}
function points(st,now){
  const g=Math.max(300,600-st.miss[0]*30);
  const read=Math.max(0,200-st.miss[1]*40);
  const puzzle=Math.max(0,100-st.miss[2]*20);
  const speed=st.limit?Math.floor(100*remaining(st,now)/st.limit):0;
  return {g,read,puzzle,speed,total:g+read+puzzle+speed};
}
function bestKey(id,limit){return id+(limit?":ur":":fri");}
function record(run,key,total,ms,timed){
  const old=run.records[key];
  if(old&&(old.total>total||old.total===total&&(!timed||old.ms<=ms)))return false;
  run.records[key]={total,ms};return true;
}
function total(run,onlyMain=false){
  return (onlyMain?mainIds:ids).reduce((sum,id)=>sum+(run.stages[id]?.result?.total||0),0);
}
function seriesKey(run){
  return "main:"+mainIds.map(id=>run.stages[id]?.limit?1:0).join("");
}
function finish(run,id,now){
  const st=run.stages[id];
  if(!st||st.result)return false;
  pause(st,now);
  const r=points(st,now);
  r.best=record(run,bestKey(id,st.limit),r.total,st.elapsed,!!st.limit);
  st.result=r;
  run.turn++;
  if(id==="light"&&mainIds.every(i=>run.stages[i]?.result&&!run.stages[i].result.legacy)){
    const allTimed=mainIds.every(i=>run.stages[i].limit>0);
    run.runBest=record(run,seriesKey(run),total(run,true),mainIds.reduce((sum,i)=>sum+run.stages[i].elapsed,0),allTimed);
  }
  return true;
}
const isDone=(s,p)=>p.id==="light"?s.sent:V.done(s,p)&&V.unlocked(s,p);
function restore(data,s){
  const run=fresh(data?.config||{});
  const valid=x=>Number.isSafeInteger(x)&&x>=0;
  for(const [k,v] of Object.entries(data?.records||{})){
    const series=/^main:[01]{5}$/.test(k);
    if((series||ids.some(i=>k===bestKey(i,0)||k===bestKey(i,1)))&&valid(v?.total)&&v.total<=(series?5000:1000)&&valid(v.ms))run.records[k]={total:v.total,ms:v.ms};
  }
  const unsettled=[];
  for(const p of V.all){
    const id=p.id,old=data?.stages?.[id],done=isDone(s,p);
    if(!old&&!done)continue;
    const st=start(run,id,0);
    st.since=null;
    st.elapsed=valid(old?.elapsed)?old.elapsed:0;
    st.miss=[0,1,2].map(i=>valid(old?.miss?.[i])?old.miss[i]:0);
    if(done&&old&&!old.result){unsettled.push(id);continue;}
    if(done){
      st.result=old?.result&&!old.result.legacy?{...points(st,0),best:!!old.result.best}:{legacy:true,total:0};
      run.turn++;
    }
  }
  run.runBest=!!data?.runBest&&s.sent;
  for(const id of unsettled)finish(run,id,0);
  return run;
}
function roles(run){
  const n=run.config.names;
  return [n[run.turn%2],n[1-run.turn%2]];
}
const api={titles,durations,ids,mainIds,settings,slot,fresh,restore,start,pause,elapsed,remaining,format,miss,points,finish,total,bestKey,seriesKey,roles,isDone};
if(typeof module!=="undefined")module.exports=api;
root.Crew=api;
})(globalThis);
