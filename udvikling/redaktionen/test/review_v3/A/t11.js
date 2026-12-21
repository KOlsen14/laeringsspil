const H=require("./h.js");
(async()=>{const b=await H.chromium.launch();
for(const vp of [{width:1366,height:768},{width:1280,height:800}]){
let {page}=await H.newPage(b,H.TESTF,{q:"?test=1",vp});
await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
await page.evaluate(()=>{const r=window.__rv;r.aabnKvarter(4);r.SV.story.laas[4]=false;r.klarTilStor(4);r.SV.by.k.K5.stDone=true;updateGaade();});
await page.evaluate(()=>window.__rv.teleport("smed:4"));await page.waitForTimeout(150);await page.keyboard.press("e");await page.waitForTimeout(150);
await page.fill("#smText","Lydmanden, som stod ved pulten, fortalte, at Skyggen var gået, fordi lampen blev rød.");await page.click("#smCheck");await page.waitForTimeout(1200);
const v=await page.evaluate(()=>{const b=document.getElementById("smVidere");if(!b)return {videre:false,out:document.getElementById("smOut").innerText.slice(0,200)};const r=b.getBoundingClientRect();return{videre:true,bottom:r.bottom,inner:innerHeight,lagScroll:document.getElementById("sSmed").scrollHeight+"/"+document.getElementById("sSmed").clientHeight};});
console.log(vp.width,JSON.stringify(v));
await page.screenshot({path:`/tmp/revA_scripts/smed_${vp.width}.png`});await page.close();}
await b.close();console.log("JS-fejl:",H.errors);})();
