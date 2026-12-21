const H=require("./h.js");
(async()=>{const b=await H.chromium.launch();
let {page}=await H.newPage(b,H.TESTF,{q:"?test=1"});
await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
for(let n=0;n<6;n++){
await page.evaluate(()=>window.__rv.teleport("oeve:0"));await page.waitForTimeout(150);await page.keyboard.press("e");await page.waitForTimeout(100);
const ok=await page.evaluate(()=>{const b=[...document.querySelectorAll("#oeB button")].find(x=>x.dataset.b==="R1");if(b)b.click();return !!b;});
await page.waitForTimeout(150);
const r=await page.evaluate(()=>{const r=window.__rv,T=r.T;const f=r.facit(1).slice();const gi=T.m.gaps.findIndex(g=>g.gul&&g.gul.length&&g.click);if(gi<0)return {skip:true,txt:T.o.tekst.slice(0,50)};f[gi]=",";r.set(f);document.getElementById("bAfl").click();
 const el=document.querySelector('[data-g="'+gi+'"]');return {gi,cls:el&&el.className,note:(document.querySelector(".gulnote")||{}).textContent,fb:document.getElementById("fb").innerText.slice(0,120),coins:document.getElementById("coins").textContent};});
console.log(JSON.stringify(r));
if(!r.skip){await page.waitForTimeout(1200);await page.screenshot({path:"/tmp/revA_scripts/gul_1280.png"});break;}
await page.evaluate(()=>{document.getElementById("bQuit").click();});await page.waitForTimeout(60);await H.closeAll(page);
}
await b.close();console.log("JS-fejl:",H.errors);})();
