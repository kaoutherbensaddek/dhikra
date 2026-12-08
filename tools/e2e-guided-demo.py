import sys, asyncio
from playwright.async_api import async_playwright
async def main():
    base = sys.argv[1]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1920,'height':1080})
        errs=[]; pg.on('console', lambda m: errs.append(m.type+': '+m.text[:300]) if m.type in('error',) else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:500]))
        await pg.goto(base); await pg.wait_for_timeout(3000)
        waits = {2:3500,3:3500,4:3000,5:4000,6:1500,7:1500,8:6000,9:7000,10:2500,11:12000,12:2000,13:2000,14:2500}
        for i in range(1,15):
            await pg.click(f'[data-testid="step-{i}"]')
            await pg.wait_for_timeout(waits.get(i,2000))
            await pg.screenshot(path=f'/tmp/step{i:02d}.png')
        print('\n'.join(errs[:30]) or 'no errors')
        await b.close()
asyncio.run(main())
