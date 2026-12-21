const H=require("./h.js");
async function tilSmed(page,vi){await page.evaluate(vi=>{const r=window.__rv;r.aabnKvarter(vi);r.klarTilStor(vi);r.SV.by.k[r.KV[vi].id].stDone=true;r.updateGaade();},vi);
  await page.evaluate(vi=>window.__rv.teleport("smed:"+vi),vi);await page.waitForTimeout(150);await page.keyboard.press("e");await page.waitForTimeout(150);}
async function prøv(page,t){await page.fill("#smText",t);await page.click("#smCheck");await page.waitForTimeout(80);
  return page.evaluate(()=>({err:document.getElementById("smErr").textContent,out:document.getElementById("smOut").innerText.slice(0,160),spring:!!document.getElementById("smSpring"),videre:!!document.getElementById("smVidere")}));}
(async()=>{const b=await H.chromium.launch();
let {page}=await H.newPage(b,H.TESTF,{q:"?test=1"});
await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
await tilSmed(page,0);
console.log("sek:",(await H.st(page)).sec, "maal:",await page.evaluate(()=>window.__rv.maal(0)));
const doven="Jeg kan godt lide fodbold og is og cola";
for(let i=1;i<=3;i++){const r=await prøv(page,doven);console.log("forsøg",i,"samme sætning:",JSON.stringify(r));}
/* klik Tjek 3 gange uden at ændre noget */
const r2=await page.evaluate(()=>!!document.getElementById("smSpring"));
if(r2){await page.click("#smSpring");await page.waitForTimeout(100);await H.closeAll(page);
 console.log("efter spring: maal =",await page.evaluate(()=>window.__rv.maal(0)),"sm=",await page.evaluate(()=>JSON.stringify(window.__rv.SV.by.k.K1.sm+"/"+window.__rv.SV.by.k.K1.smSprang)));
 console.log("rv_gem_tekst:",await page.evaluate(()=>JSON.stringify(window.__log.filter(x=>x[0]==="rv_gem_tekst").length)));}
/* Enter-spam: 3x Enter i tekstfeltet med samme tekst */
({page}=await H.newPage(b,H.TESTF,{q:"?test=1"}));await page.click("#g7");await page.waitForTimeout(300);await H.closeAll(page);
await tilSmed(page,1);
await page.fill("#smText","Hund kat bil, at hus træ sko mus.");
for(let i=0;i<3;i++){await page.focus("#smText");await page.keyboard.press("Enter");await page.waitForTimeout(30);}
console.log("K2: 3x Enter med ordsalat -> spring-knap:",await page.evaluate(()=>!!document.getElementById("smSpring")));
/* indholdstomme men korrekte */
for(const t of ["Hvis jeg skriver noget, så skriver jeg noget.","Da jeg kom hjem, var jeg hjemme igen nu."]){const r=await prøv(page,t);console.log("K2 tom:",t,"->",r.videre?"GODKENDT":"afvist",r.err||r.out.slice(0,80).replace(/\n/g," "));}
await b.close();console.log("JS-fejl:",H.errors);})();
