const H=require("./h.js");
(async()=>{const b=await H.chromium.launch();
/* 1) PRODUKTION: kan konsollen nå spillets tilstand? */
let {page}=await H.newPage(b,H.PROD);
await page.click("#g8"); await page.waitForTimeout(300); await H.closeAll(page);
const r=await page.evaluate(()=>{const out={};try{out.SV=typeof SV;out.G=typeof G;out.kst=typeof kst;out.interact=typeof interact;out.save=typeof save;out.rv=typeof window.__rv;}catch(e){out.err=e.message}return out;});
console.log("prod globals:",JSON.stringify(r));
if(r.SV==="object"){
  const r2=await page.evaluate(()=>{for(let i=0;i<5;i++)SV.story.laas[i]=true;save();updateGaade();OBJ=null;G.p.x=60.5;G.p.y=27.5;return {laas:SV.story.laas,coins:(SV.coins=9999,save(),hud(),SV.coins)};});
  console.log("prod konsol-snyd:",JSON.stringify(r2));
  await page.waitForTimeout(400);await page.screenshot({path:"/tmp/revA_scripts/prod_snyd.png"});
}
await b.close();})();
