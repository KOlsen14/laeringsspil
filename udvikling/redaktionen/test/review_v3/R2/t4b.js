const H=require("/tmp/rev2/udvikling/redaktionen/test/review_v3/A/h.js");
(async()=>{const b=await H.chromium.launch();let {page}=await H.newPage(b,H.TESTF,{q:"?test=1"});
await page.click("#g8");await page.waitForTimeout(300);await H.closeAll(page);
await page.evaluate(()=>window.__rv.aabnKvarter(1));
const giver="K2-B0";
for (const fase of ["første","jagt i gang","efter reload"]) {
 if (fase==="efter reload"){await page.reload();await page.click("#g8");await page.waitForTimeout(400);await H.closeAll(page);await page.evaluate(()=>window.__rv.aabnKvarter(1));}
 await page.evaluate(id=>window.__rv.tilPerson(id),giver);await page.waitForTimeout(200);
 const naer=await page.evaluate(()=>window.__rv.G.naer&&(window.__rv.G.naer.id||JSON.stringify(window.__rv.G.naer).slice(0,60)));
 await page.keyboard.press("e");await page.waitForTimeout(200);const s=await H.st(page);
 console.log(fase,"naer:",naer,"modal:",s.ov,s.md.slice(0,70).replace(/\n/g," "),"| jagt:",await page.evaluate(()=>!!window.__rv.jagt),"quest:",await page.evaluate(()=>JSON.stringify(window.__rv.quest("K2-Q1"))));
 if(s.ov){await page.click("#md [data-ok]").catch(()=>{});await page.waitForTimeout(150);await H.closeAll(page);}
}
await b.close();console.log("JS-fejl",H.errors);})();
