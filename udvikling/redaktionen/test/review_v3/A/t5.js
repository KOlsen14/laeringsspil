const H=require("./h.js");
(async()=>{const b=await H.chromium.launch();
let {page}=await H.newPage(b,H.TESTF,{q:"?test=1"});
await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
await page.evaluate(()=>{window.__rv.aabnKvarter(1);window.__rv.frysBeboere(true);});
const giver=await page.evaluate(()=>window.__rv.beb().find(p=>p.vi===1&&p.rolle==="q0").id);
const talk=async()=>{await page.evaluate(id=>window.__rv.tilPerson(id),giver);await page.waitForTimeout(200);console.log("  naer=",await page.evaluate(()=>window.__rv.naer()));await page.keyboard.press("e");await page.waitForTimeout(120);};
await talk();await page.click("#md [data-ok]");await page.waitForTimeout(100);
const pts=await page.evaluate(()=>window.__rv.QPOS["K2-Q1"]);
for(const [x,y] of pts){await page.evaluate(([x,y])=>{window.__rv.G.p.x=x+.5;window.__rv.G.p.y=y+.5;},[x,y]);await page.waitForTimeout(150);}
await page.waitForTimeout(200);let s3=await H.st(page);console.log("efter 4 ting:",s3.md.slice(0,60).replace(/\n/g," "));
await page.click("#md [data-ok]");await page.waitForTimeout(150);console.log("sek:",(await H.st(page)).sec);
await page.click("#bQuit");await page.waitForTimeout(80);await page.click("#md [data-ok]");await page.waitForTimeout(150);
console.log("afbrudt: jagt=",await page.evaluate(()=>JSON.stringify(window.__rv.jagt&&{slut:window.__rv.jagt.slut})),"quest=",await page.evaluate(()=>JSON.stringify(window.__rv.quest("K2-Q1"))));
await talk();console.log("tal igen:",(await H.st(page)).md.slice(0,70).replace(/\n/g," "));
await H.closeAll(page);
/* skilt-quest: tag skiltet, aflevér ikke, genindlæs */
await page.evaluate(()=>window.__rv.aabnKvarter(0));
const g1=await page.evaluate(()=>window.__rv.beb().find(p=>p.vi===0&&p.rolle==="q1").id);
await page.evaluate(id=>window.__rv.tilPerson(id),g1);await page.waitForTimeout(200);await page.keyboard.press("e");await page.waitForTimeout(100);await page.click("#md [data-ok]");await page.waitForTimeout(100);
console.log("skilt quest:",await page.evaluate(()=>JSON.stringify(window.__rv.quest("K1-Q2"))));
await b.close();console.log("JS-fejl:",H.errors);})();
