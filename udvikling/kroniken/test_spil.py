import asyncio, random
from playwright.async_api import async_playwright
async def spil(page,t,maal,extras):
    await page.goto('file://'+__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'../../kroniken/index.html'))+'')
    fejl=[]; page.on('pageerror',lambda e:fejl.append(str(e)))
    await page.click(f'#tilstand [data-t="{t}"]'); await page.select_option('#taenketid','0'); await page.select_option('#maal',maal)
    await page.click('#start')
    for i in range(2500):
        await page.wait_for_timeout(50)
        if await page.locator('#igen').count(): break
        if await page.locator('#modal').is_visible() and await page.locator('#placOK').count():
            await page.click('#placOK'); continue
        hit=False
        for sel in ['#naeste:not([disabled])','#tbVidere','#selv','#vend']:
            if await page.locator(sel).count(): await page.click(sel); hit=True; break
        if hit: continue
        if extras and await page.locator('#scene [data-udf]').count() and random.random()<.25:
            await page.locator('#scene [data-udf]').first.click(); continue
        if extras and await page.locator('[data-bytmaal]').count() and random.random()<.2:
            await page.locator('[data-bytmaal]').first.click(); continue
        g=page.locator('[data-gap]')
        n=await g.count()
        if n:
            rig=await page.evaluate("()=>{const S=window.__kroniken.S;const c=S.fase==='tb'?S.tbKort:S.hold[S.tur].kort[S.slot];let g=0;while(g<S.tl.length&&S.tl[g].y<c.e.y)g++;return g}")
            el=page.locator(f'[data-gap="{rig}"]')
            if random.random()<.65 and await el.count(): await el.click()
            else: await g.nth(random.randrange(n)).click()
    S=await page.evaluate("()=>{const S=window.__kroniken.S;const ok=S.tl.every((e,i)=>!i||S.tl[i-1].y<=e.y);return {fase:S.fase,runde:S.runde,pos:S.hold.map(h=>h.pos),tl:S.tl.length,sorteret:ok}}")
    print(t,S,'fejl:',fejl)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); page=await b.new_page(viewport={'width':1440,'height':900})
        await spil(page,'solo','20',True)
        await spil(page,'duel','20',True)
        await spil(page,'hold','20',True)
        await page.goto('file://'+__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'../../kroniken/index.html'))+''); await page.click('#start'); await page.click('#placOK')
        await page.wait_for_timeout(400); await page.screenshot(path='/tmp/t0.png')
        k=await page.locator('#traekkort').bounding_box(); g=await page.locator('[data-gap]').nth(2).bounding_box()
        await page.mouse.move(k['x']+60,k['y']+60); await page.mouse.down(); await page.mouse.move(g['x']+15,g['y']+40,steps=12)
        await page.screenshot(path='/tmp/t1.png'); await page.mouse.up(); await page.wait_for_timeout(300)
        print('efter træk:', await page.evaluate("()=>window.__kroniken.S.fase"))
        await page.click('#vend'); await page.wait_for_timeout(1500); await page.screenshot(path='/tmp/t2.png')
        await b.close()
asyncio.run(main())
