const H=require("./h.js");
(async()=>{const b=await H.chromium.launch();
let {page}=await H.newPage(b,H.TESTF,{q:"?test=1"});
await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
await page.evaluate(()=>window.__rv.aabnKvarter(4));
const keys=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"];let modals=0;
const t0=Date.now();
while(Date.now()-t0<40000){const k=keys[Math.floor(Math.random()*4)];await page.keyboard.down(k);await page.waitForTimeout(300+Math.random()*500);await page.keyboard.up(k);
 if(Math.random()<.3){await page.keyboard.press("e");await page.waitForTimeout(100);}
 const s=await H.st(page);if(s.ov||s.sec!=="sWorld"){modals++;await page.evaluate(()=>{const $=id=>document.getElementById(id);if(!$("ov").hidden){const b=$("md").querySelector("#stNo,#lqBack,[data-ok]");if(b)b.click();}if(!$("sPlay").hidden){$("bQuit").click();const ok=$("md").querySelector("[data-ok]");if(ok)ok.click();}if(!$("sSmed").hidden)$("smBack").click();if(!$("sWrite").hidden)$("wBack").click();});}
 /* står spilleren i et fast felt? */
 const bad=await page.evaluate(()=>{const p=window.__rv.pos();return window.__rv.fast(Math.floor(p.x),Math.floor(p.y));});if(bad)console.log("spiller i fast felt!",await page.evaluate(()=>window.__rv.pos()));
}
const fps=await page.evaluate(()=>new Promise(r=>{let n=0;const t=performance.now();const f=()=>{n++;if(performance.now()-t<2000)requestAnimationFrame(f);else r(n/2);};requestAnimationFrame(f);}));
const bebFast=await page.evaluate(()=>window.__rv.beb().filter(p=>window.__rv.fast(Math.floor(p.x),Math.floor(p.y))).map(p=>p.id));
console.log("modaler",modals,"fps",fps,"personer i faste felter:",bebFast,"pos",JSON.stringify(await page.evaluate(()=>window.__rv.pos())));
await b.close();console.log("JS-fejl:",H.errors);})();
