/* Blindtest (REVIEW_V3_C, 80 sætninger) – fast regressionstest. Kør: node test/blind_c/run_blind.js [-v]. Krav: 0 falske "forkert", 0 forkerte opdelinger, ≥ 43/45 fejl fanget. Indgår også i test_saetning.js. */
const S=require('../../saetning.js');
const b=require('./blind.json');
const V=process.argv.includes('-v');
let falsk=0,korSpm=0,split=0;
const fin=(t)=>{const r=S.analyser(t);return r;};
console.log('=== KORREKTE');
for(const t of b.korrekte){const r=fin(t);if(r.saetninger.length!==1){split++;console.log('SPLIT',t,r.saetninger.length);}
 for(const s of r.saetninger){const sk=s.kommaFejl.filter(f=>f.sikker),af=s.andreFejl;
  if(sk.length||af.length){falsk++;console.log('FALSK FORKERT',JSON.stringify(t),JSON.stringify(sk.map(f=>f.slags+'@'+f.ord)),JSON.stringify(af.map(a=>a.slags)));}
  const q=s.kommaFejl.filter(f=>!f.sikker).map(f=>f.slags+'@'+f.ord).concat(s.spoergsmaal.map(x=>x.slags));
  if(q.length){korSpm++;console.log('spm på korrekt',JSON.stringify(t),q.join(','));}
  if(V)console.log('  ',t,'|',s.struktur,'|',s.point,'|',s.ros);}}
console.log('=== FEJL');
let tot=0,hit=0,hitSik=0;
for(const [t,exp] of b.fejl){const r=fin(t);const s=r.saetninger[0];
 const all=r.saetninger.flatMap(x=>x.kommaFejl);const spm=r.saetninger.flatMap(x=>x.spoergsmaal);const af=r.saetninger.flatMap(x=>x.andreFejl);
 for(const e of exp){tot++;let h=null;
  if(e.startsWith('k@')||e.startsWith('o@')){const w=e.slice(2);h=all.find(f=>f.ord===w);}
  else if(e==='stort')h=af.find(a=>a.slags==='stort-bogstav');
  else if(e==='slut')h=af.find(a=>a.slags==='slut-tegn');
  else if(e==='spm')h=spm.find(a=>a.slags==='spoergsmaalstegn');
  else if(e==='gul')h=spm.find(a=>a.slags==='punktum-mulighed');
  if(h){hit++;if(h.sikker)hitSik++;}
  console.log(h?'  ok ':'MISSET',e.padEnd(10),JSON.stringify(t),'→',JSON.stringify(all.map(f=>f.slags+'@'+f.ord+(f.sikker?'!':'?'))),spm.map(x=>x.slags).join(','),af.map(x=>x.slags).join(','),'| pt',s.point,'|',s.ros);}}
console.log(`\nKorrekte: ${b.korrekte.length}, falske forkert: ${falsk}, korrekte m. spørgsmål: ${korSpm}, split-fejl: ${split}`);
console.log(`Fejl fanget: ${hit}/${tot} (sikre ${hitSik})`);
process.exit(falsk===0&&split===0&&korSpm===0&&hit>=43?0:1);
