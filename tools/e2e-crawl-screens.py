import sys, asyncio
from playwright.async_api import async_playwright
P=['home','assistant','face','recHistory','objects','reminders','places','placeDetail:{"id":"mosque"}','navigate','comfort','contacts','memories','emergency','settings','devices','privacy','demo']
C=['cg_dashboard','cg_map','cg_health','cg_alerts','cg_more','cg_meds','cg_medEdit','cg_reminders','cg_reminderEdit','cg_timeline','cg_analytics','cg_people','cg_personEdit:{"id":"amina"}','cg_memories','cg_memoryEdit:{"id":"m1"}','cg_objects','cg_objectEdit:{"id":"keys"}','cg_places','cg_placeEdit:{"id":"park"}','cg_zoneEdit:{"id":"zone_home"}','cg_devices','cg_supervisors','cg_supervisorEdit:{"id":"sup_karim"}','cg_emergencyProfile','privacy','demo']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1920,'height':1080})
        errs=[]
        pg.on('console', lambda m: errs.append(m.text[:400]) if m.type=='error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:400]))
        await pg.goto(sys.argv[1]); await pg.wait_for_timeout(3000)
        n=0
        for i in range(max(len(P),len(C))):
            for role,lst in (('Patient',P),('Caregiver',C)):
                if i>=len(lst): continue
                name,_,params=lst[i].partition(':')
                before=len(errs)
                await pg.evaluate(f"window.dhikraStore.getState().request{role}Nav('{name}', {params or 'undefined'})")
            await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'/tmp/crawl{i:02d}.png')
            if errs: print(i, P[i] if i<len(P) else '', C[i] if i<len(C) else '', errs[-3:]); errs.clear()
        print('done')
        await b.close()
asyncio.run(main())
