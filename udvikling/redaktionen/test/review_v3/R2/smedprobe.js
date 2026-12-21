const H=require("/tmp/rev2/udvikling/redaktionen/test/review_v3/A/h.js");
async function tilSmed(page,vi){await page.evaluate(vi=>{const r=window.__rv;r.aabnKvarter(vi);r.klarTilStor(vi);r.SV.by.k[r.KV[vi].id].stDone=true;r.updateGaade();},vi);
  await page.evaluate(vi=>window.__rv.teleport("smed:"+vi),vi);await page.waitForTimeout(150);await page.keyboard.press("e");await page.waitForTimeout(150);}
async function prøv(page,t){await page.fill("#smText",t);await page.click("#smCheck");await page.waitForTimeout(80);
  return page.evaluate(()=>({coins:window.__rv.SV.coins,err:document.getElementById("smErr").textContent.slice(0,90),out:document.getElementById("smOut").innerText.replace(/\n+/g," | ").slice(0,200),spring:!!document.getElementById("smSpring"),videre:!!document.getElementById("smVidere")}));}
(async()=>{const b=await H.chromium.launch();
for (const [vi, tests] of [[0,null],[1,null]]) {
let {page}=await H.newPage(b,H.TESTF,{q:"?test=1"});
await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
await tilSmed(page,vi);
const maal=await page.evaluate(vi=>window.__rv.maal(vi),vi);
const smKrav=await page.evaluate(()=>document.getElementById("sSmed").innerText.slice(0,400).replace(/\n+/g," | "));
console.log("K"+(vi+1),"krav:",smKrav);
const T = vi===0 ? [
 "Sportsklubben bold, fordi træner mål.",
 "Sportsklubben sportsklubben sportsklubben, fordi sportsklubben sportsklubben.",
 "Viggo og Asta fandt boldene, fordi de ledte.",
 "Viggo og Asta, fandt boldene, fordi de ledte.",
 "Træneren råbte og spillerne løb hjem fordi det regnede.",
 "Fordi træneren var sur.",
 "Træneren blev sur, da bolden forsvandt fra klubhuset.",
] : [
 "Avisen hovedindgangen, fordi telefonbordet vagtstuen.",
 "Journalisten skrev om Skyggen, fordi avisen manglede en historie.",
 "Journalisten skrev om Skyggen fordi avisen manglede en historie.",
 "Journalisten skrev om Skyggen, fordi avisen manglede en historie og redaktøren var vred.",
];
for(const t of T){const r=await prøv(page,t);console.log(" ",JSON.stringify(t),"->",JSON.stringify(r));}
}
await b.close();console.log("JS-fejl:",H.errors);})();
