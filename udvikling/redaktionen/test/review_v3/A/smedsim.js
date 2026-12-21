/* simulerer smedTjek-filtrene + krav uden UI */
const R=require("path").resolve(__dirname,"../../..")+"/";
const SA=require(R+"saetning.js"), M=require(R+"motor.js");
const tael=(s,t)=>s.dele.filter(d=>t.includes(d.type)).length, harHS=s=>s.dele.some(d=>d.type==="HS");
const SMED=[
 {n:"HS+LS",minOrd:7,ok:s=>harHS(s)&&tael(s,["LS","LS-indskudt"])>=1,eks:"Vi blev på banen, fordi kampen ikke var slut."},
 {n:"LS først",minOrd:7,ok:s=>s.dele.length>1&&s.dele[0].type==="LS"&&harHS(s),eks:"Da avisen kom, læste hele byen forsiden."},
 {n:"indskudt",minOrd:8,ok:s=>harHS(s)&&tael(s,["LS-indskudt"])>=1,eks:"Huset, som ligger ved skoven, er fyldt med gamle bøger."},
 {n:"HS+2LS",minOrd:9,ok:s=>harHS(s)&&tael(s,["LS","LS-indskudt"])>=2,eks:"Noor skrev, at hun ville komme, hvis bussen var til tiden."},
 {n:"HS+indsk+LS",minOrd:10,ok:s=>harHS(s)&&tael(s,["LS-indskudt"])>=1&&tael(s,["LS"])>=1,eks:"Værten, der sad ved mikrofonen, sagde, at udsendelsen var slut."}];
function tjek(t,vi){const k=SMED[vi];const w=t.toLowerCase().match(/\p{L}+/gu)||[];
 if(M.volapyk(t))return"AFVIST volapyk"; if(w.length<k.minOrd)return"AFVIST kort"; if(new Set(w).size/w.length<.6)return"AFVIST gentagelse";
 if(M.kopi(t,[k.eks].concat(SMED.map(x=>x.eks)))>=.5)return"AFVIST kopi";
 const A=SA.analyser(t),S=A.saetninger[0]; if(A.saetninger.length!==1||!S)return"AFVIST ikke én sætning";
 const sikre=S.kommaFejl.filter(f=>f.sikker).concat(S.andreFejl||[]);
 if(sikre.length)return"NÆSTEN: "+sikre.map(f=>f.besked).join(" | ");
 if(!k.ok(S))return"FORKERT KONSTR ("+S.struktur+")";
 return"GODKENDT ("+S.struktur+", "+S.stjerner+"★, niv "+S.niveau+") spm="+(S.kommaFejl.filter(f=>!f.sikker).length+(S.spoergsmaal||[]).length);}
const cases=[
 [0,"Jeg siger nu, at jeg siger noget mere."],
 [0,"Jeg ved det, at jeg ved noget om det."],
 [0,"Jeg skriver en sætning, fordi jeg skal skrive en."],
 [0,"Hund kat bil, at hus træ sko mus."],
 [0,"Blå kage løber, fordi stol synger grønt."],
 [0,"Asdf qwer zxcv, at hjkl uiop vbnm tyu."],
 [0,"Jeg kan godt lide fodbold og is og cola"],
 [0,"Vi blev på banen, fordi kampen ikke var helt slut endnu."],
 [0,"Vi blev på pladsen, fordi kampen ikke var slut."],
 [0,"Jeg tror at hun kommer i morgen til kampen."],
 [0,"Jeg tror, at hun kommer i morgen til kampen."],
 [0,"Hej hej hej, at hej hej hej hej."],
 [0,"Jeg er glad, fordi jeg er glad og sur."],
 [1,"Da jeg kom hjem, var jeg hjemme igen nu."],
 [1,"Hvis jeg skriver noget, så skriver jeg noget."],
 [2,"Manden, som er en mand, er en mand der."],
 [2,"Ting, som er ting, er bare ting og sager."],
 [3,"Jeg siger, at jeg siger, at jeg siger noget."],
 [3,"Jeg ved, at du ved, at jeg ved det nu."],
 [4,"Han, der er han, siger, at han er ham selv."],
 [4,"Det, der er det, er det, som det er nu."],
 [0,"Jeg siger, at jeg siger noget."],
 [0,"Vi kom for sent, bussen var kørt, fordi vi sov."],
 [0,"Jeg ved, at Skyggen er i byen, men den er usynlig."],
 [0,"jeg ved at skyggen er i byen men den er usynlig"],
 [0,"Når når når, at at at fordi fordi fordi."],
];
for(const [vi,t] of cases) console.log("K"+(vi+1)+" | "+t+"\n     -> "+tjek(t,vi));
