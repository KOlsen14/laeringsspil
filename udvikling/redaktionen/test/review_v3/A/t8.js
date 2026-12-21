const H=require("./h.js");
(async()=>{const b=await H.chromium.launch();
for(const vp of [{width:1280,height:800},{width:1366,height:768}]){
let {page}=await H.newPage(b,H.TESTF,{q:"?test=1",vp});
await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
await page.evaluate(()=>{window.__rv.aabnKvarter(4);for(let v=0;v<5;v++){window.__rv.klarTilStor(v);window.__rv.SV.by.k[window.__rv.KV[v].id].stDone=true;}updateGaade();window.__rv.frysBeboere(true);});
const geo=await page.evaluate(()=>{const c=document.getElementById("cv").getBoundingClientRect(),p=document.getElementById("prompt").getBoundingClientRect();return{cv:[c.top,c.bottom,c.height],T:window.__rv.G.T};});
console.log(vp.width,"canvas",JSON.stringify(geo));
for(const id of ["smed:0","smed:3","smed:4","dintur:3","dintur:4","oeve:4","laas:4","lokke:4:i","st:4"]){
 const okk=await page.evaluate(id=>window.__rv.teleport(id),id);if(!okk){console.log("ingen",id);continue;}
 await page.waitForTimeout(250);
 /* skilte der overlapper prompten: beregn alle objekter med skilt og deres skærmposition */
 const ov=await page.evaluate(()=>{const r=window.__rv,c=document.getElementById("cv").getBoundingClientRect(),pr=document.getElementById("prompt");if(pr.hidden)return {prompt:false};const p=pr.getBoundingClientRect();
   return {prompt:document.getElementById("bAct").textContent,over:r.objs().filter(o=>!o.skjult&&o.label).map(o=>{const s=r.skaerm(o.x,o.y);return{l:o.label,x:c.left+s.x,y:c.top+s.y+r.G.T*.6};}).filter(o=>o.x>p.left-40&&o.x<p.right+40&&o.y>p.top-8&&o.y<p.bottom+8).map(o=>o.l)};});
 console.log("  ",id,JSON.stringify(ov));
 if(["smed:4","dintur:3","smed:3"].includes(id))await page.screenshot({path:`/tmp/revA_scripts/by_${vp.width}_${id.replace(":","")}.png`});
}
await page.close();}
await b.close();console.log("JS-fejl:",H.errors);})();
