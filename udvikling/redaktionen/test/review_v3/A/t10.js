const H=require("./h.js");
/* gættebot: løser en klik-opgave KUN ud fra det, UI'et viser (røde mærker + antal manglende), uden facit */
async function bot(page){
  const n=await page.evaluate(()=>window.__rv.T.m.gaps.length);
  const gaps=await page.evaluate(()=>window.__rv.T.m.gaps.map((g,i)=>g.click?i:-1).filter(i=>i>=0));
  const need=await page.evaluate(()=>M_need=window.__rv.grade().need);
  /* aflever med komma i de første 'need' huller */
  const a=Array(n).fill("");gaps.slice(0,need).forEach(i=>a[i]=",");
  await page.evaluate(a=>window.__rv.set(a),a);await page.click("#bAfl");let checks=1;
  const cand={};gaps.forEach(i=>cand[i]=["",",",".","?"]);
  for(let it=0;it<200;it++){
    const s=await page.evaluate(()=>({ph:window.__rv.T.phase,red:[...document.querySelectorAll(".gap.st-bad")].map(e=>+e.dataset.g),fb:document.getElementById("fb").innerText}));
    if(s.ph==="done")return {checks,ok:true};
    const m=s.fb.match(/mangler (\d+) tegn/g);const blind=/Mange af dine tegn/.test(s.fb);
    /* røde: fjern valgmulighed og prøv næste */
    for(const i of s.red){cand[i]=cand[i].filter(x=>x!==a[i]);a[i]=cand[i].find(x=>x!=="")||"";}
    if(blind){gaps.forEach(i=>a[i]="");}
    else if(!s.red.length){ /* ingen røde, men der mangler: sæt komma et nyt sted */
      const free=gaps.filter(i=>a[i]===""&&cand[i].length>1);
      const i=free[0];if(i==null)return{checks,ok:false};a[i]=cand[i].find(x=>x!=="");cand[i]=cand[i].filter(x=>x!=="");}
    await page.evaluate(a=>{window.__rv.T.ans=a.slice();},a);await page.click("#bFix");checks++;await page.waitForTimeout(20);
  }
  return {checks,ok:false};
}
(async()=>{const b=await H.chromium.launch();
let {page}=await H.newPage(b,H.TESTF,{q:"?test=1"});
await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
for(const bane of ["R1","R2"]){for(let k=0;k<3;k++){
 await page.evaluate(()=>window.__rv.teleport("oeve:0"));await page.waitForTimeout(150);await page.keyboard.press("e");await page.waitForTimeout(80);
 await page.evaluate(b=>{[...document.querySelectorAll("#oeB button")].find(x=>x.dataset.b===b).click();},bane);await page.waitForTimeout(100);
 const t0=Date.now();const r=await bot(page);console.log(bane,"gættebot:",JSON.stringify(r),"gaps:",await page.evaluate(()=>window.__rv.T.m.gaps.filter(g=>g.click).length),(Date.now()-t0)+"ms");
 if(r.ok){await page.click("#bNext");}else{await page.click("#bQuit");await page.click("#md [data-ok]");}await page.waitForTimeout(80);await H.closeAll(page);}}
await b.close();console.log("JS-fejl:",H.errors);})();
