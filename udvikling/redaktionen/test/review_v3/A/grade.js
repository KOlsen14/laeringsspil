const M=require(require("path").resolve(__dirname,"../../../motor.js"));
function run(o,setter,label){const m=M.parse(o,new Set());const a=M.blank(m);const f=M.facit(m,1);
 m.words.forEach((w,i)=>a[i]=f[i]);setter(a,m);const g=M.grade(m,a);
 console.log(label.padEnd(48),"ok="+g.ok,"gul="+g.gul.length,"res=",g.res.map((r,i)=>r?i+":"+r:"").filter(Boolean).join(" "),"| menu:",M.menuFor(o.bane).map(x=>x[1]).join("/"));}
const idx=(m,w)=>m.words.findIndex(x=>x.base.replace(/[^\p{L}]/gu,"").toLowerCase()===w);
const r1={id:"x1",bane:"R1",type:"klik",tekst:"Vi kom for sent. Bussen var kørt. Vi gik hjem, og så spiste vi."};
run(r1,()=>{},"R1 facit");
run(r1,(a,m)=>{a[idx(m,"sent")]=","},"R1 komma mellem HS uden bindeord (gul)");
run(r1,(a,m)=>{a[idx(m,"sent")]="?"},"R1 ? i stedet for punktum");
const r2={id:"x2",bane:"R2",type:"klik",tekst:"Det regnede, men vi gik en tur, og vi fik is."};
run(r2,()=>{},"R2 facit");
run(r2,(a,m)=>{a[idx(m,"regnede")]="."},"R2 punktum foran men (godkendt)");
run(r2,(a,m)=>{a[idx(m,"regnede")]=""},"R2 intet foran men");
const r4={id:"x4",bane:"R4",type:"klik",tekst:"Jeg tror, at hun kommer, når det bliver mørkt."};
run(r4,()=>{},"R4 facit");
run(r4,(a,m)=>{a[idx(m,"tror")]=""},"R4 uden startkomma (skal være fejl)");
run(r4,(a,m)=>{a[idx(m,"tror")]="."},"R4 punktum foran at");
const r3={id:"x3",bane:"R3",type:"klik",tekst:"Da vi kom hjem, var der mørkt, fordi lyset var gået."};
run(r3,(a,m)=>{a[idx(m,"mørkt")]=""},"R3 uden startkomma foran fordi");
