const H=require("./h.js");
const SRV={coins:321,story:{intro:true,kap:{},spor:{},laas:{0:true,1:true},slut:false},by:{k:{K1:{ank:true,stDone:true,sm:true,dt:true},K2:{ank:true,stDone:true,sm:true,dt:true}},q:{},lille:{}}};
(async()=>{const b=await H.chromium.launch();
/* A: hent fejler på en ny computer */
let {page}=await H.newPage(b,H.TESTF,{q:"?test=1",init:[s=>{window.__mockSeed={fremskridt:s};window.__fail={rv_hent_fremskridt:true};},SRV]});
/* v3: hentning fejler → besked først, derefter byen */await page.fill("#lc","482913");await page.fill("#la","Lynræv-17");await page.fill("#lp","1234");await page.click("#fLogin button");await page.waitForFunction(()=>!document.getElementById("ov").hidden,null,{timeout:8000});console.log("besked:",(await H.st(page)).md.slice(0,80).replace(/\n/g," "));await H.closeAll(page);await page.waitForTimeout(1200);
let r=await page.evaluate(()=>({gem:window.__log.filter(x=>x[0]==="rv_gem_fremskridt").map(x=>({coins:x[1].p_fremskridt.coins,laas:x[1].p_fremskridt.story.laas})),srv:window.__mock.fremskridt&&{coins:window.__mock.fremskridt.coins,laas:window.__mock.fremskridt.story.laas}}));
console.log("A) hent fejlede -> sendt:",JSON.stringify(r.gem),"server nu:",JSON.stringify(r.srv));
/* B: to faner – A er nået længst, B (gammel) gemmer bagefter */
({page}=await H.newPage(b,H.TESTF,{q:"?test=1",init:[s=>{window.__mockSeed={fremskridt:s};},SRV]}));
await H.login(page);await page.waitForTimeout(300);await H.closeAll(page);
const c0=await page.evaluate(()=>document.getElementById("coins").textContent);
console.log("B) login henter server-fremskridt:",c0,await page.evaluate(()=>document.getElementById("gTit").textContent+" | "+document.getElementById("kvNavn").textContent));
/* C: log ud hurtigt efter handling: gemmes? */
await page.evaluate(()=>{window.__rv.SV.coins+=7;window.__rv.updateGaade();});await page.click("#bOut");await page.waitForTimeout(400);
console.log("C) logud straks efter +7: server coins =",await page.evaluate(()=>window.__mock.fremskridt.coins));
/* D: login igen på samme side (anden elev?) – lokal nøgle */
console.log("D) localStorage-nøgler efter logud:",await page.evaluate(()=>Object.keys(localStorage)));
await b.close();console.log("JS-fejl:",H.errors);})();
