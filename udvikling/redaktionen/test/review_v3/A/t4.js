const H=require("./h.js");
(async()=>{const b=await H.chromium.launch();
let {page}=await H.newPage(b,H.TESTF,{q:"?test=1"});
await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
const info=await page.evaluate(()=>{const r=window.__rv;return {quests:r.LIV.map(L=>L.quests.map(q=>q.type+":"+(r.QPOS[q.id]||[]).length)),beb:r.beb().map(p=>p.id+":"+p.celler.length),smed:r.SMEDPOS};});
console.log(JSON.stringify(info));
/* jagt i K2 */
await page.evaluate(()=>window.__rv.aabnKvarter(1));
const giver=await page.evaluate(()=>window.__rv.beb().find(p=>p.vi===1&&p.rolle==="q0").id);
await page.evaluate(id=>{window.__rv.frysBeboere(true);window.__rv.tilPerson(id);},giver);await page.waitForTimeout(150);
console.log("naer:",await page.evaluate(()=>window.__rv.naer()));
await page.keyboard.press("e");await page.waitForTimeout(100);console.log("modal:",(await H.st(page)).md.slice(0,60));
await page.click("#md [data-ok]");await page.waitForTimeout(200);
let j=await page.evaluate(()=>window.__rv.jagt&&window.__rv.jagt.tid);console.log("jagt tid",j);
/* timer pauser i notesbogen? */
await page.keyboard.press("n");await page.waitForTimeout(3000);let j2=await page.evaluate(()=>window.__rv.jagt.tid);console.log("efter 3s med notesbog åben:",j2,"(fald:",(j-j2).toFixed(2),")");
await H.closeAll(page);
/* tal med giveren under jagten */
await page.evaluate(id=>window.__rv.tilPerson(id),giver);await page.waitForTimeout(150);
await page.evaluate(()=>window.__rv.saetJagtTid(20));
await page.keyboard.press("e");await page.waitForTimeout(100);const s=await H.st(page);console.log("tal med giver midt i jagt -> modal:",s.ov,s.md.slice(0,80).replace(/\n/g," "));
if(s.ov){await page.click("#md [data-ok]");await page.waitForTimeout(100);console.log("jagt tid efter genstart:",await page.evaluate(()=>window.__rv.jagt.tid));}
/* genindlæs midt i jagten */
await page.reload();await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
console.log("efter reload: jagt=",await page.evaluate(()=>!!window.__rv.jagt),"quest=",await page.evaluate(()=>JSON.stringify(window.__rv.quest("K2-Q1"))));
/* jagt fuldført men tekst afbrudt (Tilbage til byen) */
await page.evaluate(()=>window.__rv.aabnKvarter(1));
await page.evaluate(id=>window.__rv.tilPerson(id),giver);await page.waitForTimeout(150);await page.keyboard.press("e");await page.waitForTimeout(80);await page.click("#md [data-ok]");await page.waitForTimeout(100);
const pts=await page.evaluate(()=>window.__rv.QPOS["K2-Q1"]);
for(const [x,y] of pts){await page.evaluate(([x,y])=>{window.__rv.G.p.x=x+.5;window.__rv.G.p.y=y+.5;},[x,y]);await page.waitForTimeout(120);}
await page.waitForTimeout(200);let s3=await H.st(page);console.log("efter 4 ting:",s3.md.slice(0,60).replace(/\n/g," "));
await page.click("#md [data-ok]");await page.waitForTimeout(150);console.log("sek:",(await H.st(page)).sec);
await page.click("#bQuit");await page.waitForTimeout(80);await page.click("#md [data-ok]");await page.waitForTimeout(150);
console.log("afbrudt: jagt=",await page.evaluate(()=>JSON.stringify(window.__rv.jagt&&{slut:window.__rv.jagt.slut})),"quest=",await page.evaluate(()=>JSON.stringify(window.__rv.quest("K2-Q1"))),"hud skjult:",await page.evaluate(()=>document.getElementById("jagtHud").hidden));
await page.evaluate(id=>window.__rv.tilPerson(id),giver);await page.waitForTimeout(150);await page.keyboard.press("e");await page.waitForTimeout(80);console.log("tal igen:",(await H.st(page)).md.slice(0,60).replace(/\n/g," "));
await b.close();console.log("JS-fejl:",H.errors);})();
